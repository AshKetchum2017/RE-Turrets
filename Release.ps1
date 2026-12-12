#Requires -Version 5.1
<#
.SYNOPSIS
Membuat ZIP developer dan publik untuk versi di src/mod.hjson. Opsi -Publish mengunggah ZIP publik.
.EXAMPLE
.\Release.ps1
.EXAMPLE
.\Release.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess, DefaultParameterSetName = 'Build')]
param(
    [string]$Version,

    [Parameter(Mandatory, ParameterSetName = 'VerifyPublic')]
    [switch]$VerifyPublic,

    [Parameter(Mandatory, ParameterSetName = 'Publish')]
    [switch]$Publish,

    [Parameter(ParameterSetName = 'Publish')]
    [ValidatePattern('^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$')]
    [string]$Repository = 'AshKetchum2017/RE-Turrets',

    [Parameter(ParameterSetName = 'Publish')]
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9._/-]*$')]
    [string]$SourceBranch = 'main',

    [Parameter(ParameterSetName = 'Publish')]
    [switch]$Draft
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Read-ManifestValue {
    param([string]$Manifest, [string]$Key)

    $pattern = '(?m)^[ \t]*' + [regex]::Escape($Key) + '[ \t]*:[ \t]*"([^"\r\n]+)"[ \t]*,?[ \t]*\r?$'
    $fields = [regex]::Matches($Manifest, $pattern)
    if ($fields.Count -ne 1) { throw "Deklarasikan $Key satu kali sebagai nilai berpetik di src/mod.hjson." }
    return $fields[0].Groups[1].Value
}

function Get-ReleaseFileHash {
    param([string]$Path)

    $stream = [IO.File]::OpenRead($Path)
    try {
        return (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
    } finally {
        $stream.Dispose()
    }
}

function Assert-ReleaseZip {
    param([string]$Path, $ExpectedHashes)

    $zip = [IO.Compression.ZipFile]::OpenRead($Path)
    try {
        if ($zip.Entries.Count -ne $ExpectedHashes.Count) { throw "Jumlah file berbeda di $Path." }

        $seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
        foreach ($entry in $zip.Entries) {
            $name = $entry.FullName
            if (!$ExpectedHashes.ContainsKey($name) -or !$seen.Add($name)) {
                throw "Entri ZIP tidak dikenal atau ganda di $Path [$name]."
            }

            $stream = $entry.Open()
            try {
                $hash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
            } finally {
                $stream.Dispose()
            }
            if ($hash -ne $ExpectedHashes[$name]) { throw "Isi $name berbeda dari sumber di $Path." }
        }
    } finally {
        $zip.Dispose()
    }
}

function Get-ReleaseProfiles {
    param($SourceHashes, [string]$Dist, [string]$ArtifactBase, [string]$Tag)

    $prototypeEntries = @(
        'content/blocks/re-turret.hjson'
        'scripts/blocks/turrets/re-turret.js'
        'scripts/libs/re-adaptive-target-sync.js'
        'scripts/libs/re-adaptive-targeting.js'
        'sprites/blocks/re-turret.png'
    )
    $present = @($prototypeEntries | Where-Object { $SourceHashes.ContainsKey($_) })
    if ($present.Count -gt 0) {
        if ($present.Count -ne $prototypeEntries.Count) { throw 'File Items Turret di src tidak lengkap.' }
        [pscustomobject]@{
            Path = Join-Path $Dist "$ArtifactBase-dev-$Tag.zip"
            Hashes = $SourceHashes
        }
    }

    $publicHashes = [Collections.Generic.Dictionary[string,string]]::new($SourceHashes, [StringComparer]::Ordinal)
    foreach ($entry in $prototypeEntries) { [void]$publicHashes.Remove($entry) }
    [pscustomobject]@{
        Path = Join-Path $Dist "$ArtifactBase-$Tag.zip"
        Hashes = $publicHashes
    }
}

function Invoke-ReleaseCommand {
    param([string]$Executable, [string[]]$Arguments, [string]$Action, [string[]]$InputLines)

    # PowerShell 5.1 dapat memperlakukan stderr program native sebagai error PowerShell.
    $ErrorActionPreference = 'Continue'
    if ($PSBoundParameters.ContainsKey('InputLines')) {
        $OutputEncoding = [Text.UTF8Encoding]::new($false)
        $output = @($InputLines | & $Executable @Arguments 2>&1 | ForEach-Object { $_.ToString() })
    } else {
        $output = @(& $Executable @Arguments 2>&1 | ForEach-Object { $_.ToString() })
    }
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
        $details = $output -join [Environment]::NewLine
        throw "$Action gagal (kode $exitCode).`n$details"
    }
    $output
}

function Invoke-ReleaseApi {
    param([string]$Path, [string[]]$Options = @(), [string]$Action)

    Invoke-ReleaseCommand $gh.Source (@('api', '--hostname', 'github.com', "repos/$repository/$Path") + $Options) $Action
}

function Assert-RemoteSource {
    param([string]$Commit)

    $treeJson = Invoke-ReleaseApi "git/trees/${Commit}?recursive=1" -Action "Pembacaan file commit $Commit"
    $tree = ConvertFrom-Json -InputObject ($treeJson -join [Environment]::NewLine)
    if ($tree.truncated) { throw "Daftar file commit $Commit terpotong di GitHub." }

    $remoteFiles = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
    foreach ($entry in $tree.tree) {
        if (!$entry.path.StartsWith('src/', [StringComparison]::Ordinal) -or $entry.type -eq 'tree') { continue }
        if ($entry.path.StartsWith("src/$conceptPrefix", [StringComparison]::OrdinalIgnoreCase)) { continue }
        if ($entry.type -ne 'blob' -or $entry.mode -notin @('100644', '100755')) {
            throw "Tautan atau submodule ditemukan pada commit $Commit [$($entry.path)]."
        }
        $remoteFiles.Add($entry.path, $entry.sha)
    }

    # Gunakan filter Git untuk membandingkan isi source, termasuk normalisasi CRLF dan LF.
    $paths = @($sourcePaths.Keys | Sort-Object | ForEach-Object { "src/$_" })
    $hashes = @(Invoke-ReleaseCommand $git.Source @('-C', $root.FullName, 'hash-object', '--stdin-paths') `
        'Pemeriksaan hash source dengan Git' -InputLines $paths)
    if ($hashes.Count -ne $paths.Count) { throw 'Jumlah hash source dari Git tidak sesuai.' }

    for ($index = 0; $index -lt $paths.Count; $index++) {
        $path = $paths[$index]
        if (!$remoteFiles.ContainsKey($path) -or $remoteFiles[$path] -cne $hashes[$index]) {
            throw "File $path berbeda dari commit $Commit di $repository. Push perubahan src ke cabang utama atau gunakan versi yang sesuai."
        }
    }
    if ($remoteFiles.Count -ne $paths.Count) { throw "Daftar file src berbeda dari commit $Commit di $repository." }
}

function Get-GitHubRelease {
    $items = @(Invoke-ReleaseApi 'releases' -Options @('--paginate', '--jq', '.[]') -Action "Pencarian rilis $tag" |
        ForEach-Object { ConvertFrom-Json -InputObject $_ } | Where-Object { $_.tag_name -ceq $tag })
    if ($items.Count -gt 1) { throw "Lebih dari satu rilis memakai tag $tag di $repository." }
    if ($items.Count -eq 1) { return $items[0] }
}

function Assert-GitHubAsset {
    param($Release)

    $assets = @($Release.assets | Where-Object { $_.name -ceq $zipFile.Name })
    if ($assets.Count -ne 1 -or $assets[0].state -ne 'uploaded' -or $assets[0].size -ne $zipFile.Length) {
        throw "Aset $($zipFile.Name) belum terverifikasi pada rilis $tag. Periksa aset di GitHub."
    }
    $digest = $assets[0].PSObject.Properties['digest']
    if ($null -eq $digest -or $digest.Value -ine "sha256:$zipHash") {
        throw "SHA-256 aset $($zipFile.Name) di GitHub tidak cocok atau belum tersedia. Periksa aset sebelum mengulangi."
    }
}

$root = Get-Item -LiteralPath $PSScriptRoot
$src = Get-Item -LiteralPath (Join-Path $root.FullName 'src')
if (!$src.PSIsContainer -or ($src.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Direktori src harus berada di dalam root mod.'
}
$manifestPath = Join-Path $src.FullName 'mod.hjson'
$manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8
$modId = Read-ManifestValue $manifest 'name'
$sourceVersion = Read-ManifestValue $manifest 'version'
$versionPattern = '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$'
if ($modId -cnotmatch '^[a-z0-9]+(-[a-z0-9]+)*$') { throw "ID mod tidak valid [$modId]." }
if ($sourceVersion -cnotmatch $versionPattern) { throw "Format versi mod tidak didukung [$sourceVersion]." }
if ($PSBoundParameters.ContainsKey('Version') -and $Version -cne $sourceVersion) {
    throw "Versi yang diminta [$Version] berbeda dari versi manifest [$sourceVersion]."
}

$tag = "v$sourceVersion"
$artifactBase = ($root.Name -replace '[^A-Za-z0-9-]+', '-').Trim('-')
if (!$artifactBase) { $artifactBase = $modId }
$dist = Join-Path $root.FullName 'dist'
if (Test-Path -LiteralPath $dist) {
    $distItem = Get-Item -LiteralPath $dist
    if (!$distItem.PSIsContainer -or ($distItem.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw "Folder output harus berupa direktori lokal [$dist]."
    }
}

$validator = Join-Path $root.FullName 'tools\validate-content.ps1'
if (Test-Path -LiteralPath $validator -PathType Leaf) {
    & $validator -ModRoot $src.FullName
    if ($LASTEXITCODE -ne 0) { throw "Validasi konten gagal untuk $modId." }
}

Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$sourcePaths = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
$sourceHashes = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
$prefixLength = $src.FullName.Length + 1
$conceptPrefix = 'sprites/concepts/'
foreach ($item in Get-ChildItem -LiteralPath $src.FullName -Recurse -Force) {
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Tautan lokal ditemukan di src [$($item.FullName)]." }
    if ($item.PSIsContainer) { continue }

    $entry = $item.FullName.Substring($prefixLength).Replace('\', '/')
    if ($entry.StartsWith($conceptPrefix, [StringComparison]::OrdinalIgnoreCase)) { continue }
    $sourcePaths.Add($entry, $item.FullName)
    $sourceHashes.Add($entry, (Get-ReleaseFileHash $item.FullName))
}

$profiles = @(Get-ReleaseProfiles $sourceHashes $dist $artifactBase $tag)
$zipPath = $profiles[-1].Path

if ($VerifyPublic) {
    if (!(Test-Path -LiteralPath $zipPath -PathType Leaf)) { throw "ZIP publik belum ditemukan [$zipPath]." }
    Assert-ReleaseZip $zipPath $profiles[-1].Hashes
    $profiles[-1]
    return
}

foreach ($releaseProfile in $profiles) {
    if (!(Test-Path -LiteralPath $releaseProfile.Path)) { continue }
    try {
        Assert-ReleaseZip $releaseProfile.Path $releaseProfile.Hashes
    } catch {
        throw "ZIP versi $sourceVersion sudah ada dan berbeda dari src. Gunakan versi baru untuk isi yang berbeda. $($_.Exception.Message)"
    }
}

if ($Publish -and !$WhatIfPreference) {
    $gh = Get-Command gh -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $git = Get-Command git -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -eq $gh -or $null -eq $git) { throw 'Git dan GitHub CLI (gh) diperlukan untuk publikasi.' }

    $gitRoot = Invoke-ReleaseCommand $git.Source @('-C', $root.FullName, 'rev-parse', '--show-toplevel') 'Pemeriksaan root Git'
    if ([IO.Path]::GetFullPath($gitRoot) -ine $root.FullName) { throw 'Jalankan publikasi dari checkout Git mod ini.' }

    $remoteRef = "refs/tags/$tag"
    $matchingRefs = @(Invoke-ReleaseApi "git/matching-refs/tags/$tag" -Options @('--jq', '.[].ref') -Action "Pemeriksaan tag $tag")
    $hasTag = $matchingRefs -ccontains $remoteRef
    $commitRef = if ($hasTag) { $remoteRef } else { "refs/heads/$SourceBranch" }
    $commit = Invoke-ReleaseApi "commits/$commitRef" -Options @('--jq', '.sha') -Action 'Pembacaan commit rilis'
    if ($commit -cnotmatch '^[0-9a-f]{40}$') { throw "SHA commit rilis tidak valid di $repository." }
    Assert-RemoteSource $commit
    Write-Host "Commit GitHub $commit"
}

Write-Host "Mod $modId | Versi $sourceVersion | Tag $tag"
foreach ($releaseProfile in $profiles) {
    if (!(Test-Path -LiteralPath $releaseProfile.Path)) {
        if (!$PSCmdlet.ShouldProcess($releaseProfile.Path, 'Buat ZIP rilis')) { continue }
        [void][IO.Directory]::CreateDirectory($dist)
        $tempZip = Join-Path $dist ('.' + [guid]::NewGuid().ToString('N') + '.tmp')

        try {
            $zip = [IO.Compression.ZipFile]::Open($tempZip, [IO.Compression.ZipArchiveMode]::Create)
            try {
                foreach ($entry in ($releaseProfile.Hashes.Keys | Sort-Object)) {
                    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $sourcePaths[$entry], $entry)
                }
            } finally {
                $zip.Dispose()
            }

            Assert-ReleaseZip $tempZip $releaseProfile.Hashes
            [IO.File]::Move($tempZip, $releaseProfile.Path)
        } finally {
            if ([IO.File]::Exists($tempZip)) { [IO.File]::Delete($tempZip) }
        }
    }

    Write-Host "ZIP $($releaseProfile.Path)"
    $profileHash = Get-ReleaseFileHash $releaseProfile.Path
    Write-Host "SHA-256 $profileHash"
    if ($releaseProfile.Path -ceq $zipPath) { $zipHash = $profileHash }
}

if (!$Publish -or !$PSCmdlet.ShouldProcess("$repository/$tag", "Buat tag jika diperlukan, unggah $([IO.Path]::GetFileName($zipPath)), dan siapkan rilis")) { return }
$zipFile = Get-Item -LiteralPath $zipPath

if (!$hasTag) {
    $null = Invoke-ReleaseApi 'git/refs' -Options @('--method', 'POST', '-f', "ref=$remoteRef", '-f', "sha=$commit") `
        -Action "Pembuatan tag $tag di $repository"
}

$release = Get-GitHubRelease
if ($null -eq $release) {
    $notes = "Import the $($zipFile.Name) asset into Mindustry."
    $command = @('release', 'create', $tag, '--repo', $repository, '--verify-tag', '--draft', '--notes', $notes, '--title', "$artifactBase $tag")
    if ($sourceVersion.Contains('-')) { $command += '--prerelease' }
    $null = Invoke-ReleaseCommand $gh.Source $command "Pembuatan draft rilis $tag"
    $release = Get-GitHubRelease
    if ($null -eq $release) { throw "Draft rilis $tag belum ditemukan. Ulangi perintah untuk memeriksa statusnya." }
}

$tagCommit = Invoke-ReleaseApi "commits/$remoteRef" -Options @('--jq', '.sha') -Action "Verifikasi commit tag $tag"
if ($tagCommit -cne $commit) { throw "Tag $tag sekarang menunjuk ke commit lain di $repository." }

if (@($release.assets | Where-Object { $_.name -ceq $zipFile.Name }).Count -eq 0) {
    Invoke-ReleaseCommand $gh.Source @('release', 'upload', $tag, $zipPath, '--repo', $repository) "Unggah aset rilis $tag"
    $release = Get-GitHubRelease
    if ($null -eq $release) { throw "Rilis $tag belum ditemukan setelah pengunggahan." }
}
Assert-GitHubAsset $release

if (!$Draft -and $release.draft) {
    Invoke-ReleaseCommand $gh.Source @('release', 'edit', $tag, '--draft=false', '--repo', $repository) "Publikasi rilis $tag"
    $release = Get-GitHubRelease
    if ($null -eq $release -or $release.draft) { throw "Publikasi rilis $tag belum terverifikasi." }
}
Write-Host "Aset build terverifikasi di $($release.html_url)"
