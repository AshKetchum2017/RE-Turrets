#Requires -Version 5.1
<#
.SYNOPSIS
Membuat ZIP impor untuk versi di src/mod.hjson atau mengunggahnya ke GitHub Releases.
.EXAMPLE
.\Release.ps1
.EXAMPLE
.\Release.ps1 -Publish -Repository owner/re-turrets -WhatIf
#>
[CmdletBinding(SupportsShouldProcess, DefaultParameterSetName = 'Build')]
param(
    [string]$Version,

    [Parameter(Mandatory, ParameterSetName = 'Publish')]
    [switch]$Publish,

    [Parameter(ParameterSetName = 'Publish')]
    [ValidatePattern('^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$')]
    [string]$Repository,

    [Parameter(ParameterSetName = 'Publish')]
    [switch]$Draft
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if ($Publish -and [string]::IsNullOrWhiteSpace($Repository)) {
    throw 'Sertakan -Repository owner/repo saat repositori RE: Turrets sudah tersedia.'
}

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

function Invoke-ReleaseGh {
    param([string]$Executable, [string[]]$Arguments, [string]$Action)

    # PowerShell 5.1 dapat memperlakukan stderr program native sebagai error PowerShell.
    $ErrorActionPreference = 'Continue'
    $output = @(& $Executable @Arguments 2>&1 | ForEach-Object { $_.ToString() })
    $exitCode = $LASTEXITCODE
    if ($exitCode -ne 0) {
        $details = $output -join [Environment]::NewLine
        throw "$Action gagal (kode $exitCode).`n$details"
    }
    $output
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
$zipPath = Join-Path $dist "$artifactBase-$tag.zip"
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
foreach ($item in Get-ChildItem -LiteralPath $src.FullName -Recurse -Force) {
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Tautan lokal ditemukan di src [$($item.FullName)]." }
    if ($item.PSIsContainer) { continue }

    $entry = $item.FullName.Substring($prefixLength).Replace('\', '/')
    $sourcePaths.Add($entry, $item.FullName)
    $sourceHashes.Add($entry, (Get-ReleaseFileHash $item.FullName))
}

Write-Host "Mod $modId | Versi $sourceVersion | Tag $tag"
if (Test-Path -LiteralPath $zipPath) {
    try {
        Assert-ReleaseZip $zipPath $sourceHashes
    } catch {
        throw "ZIP versi $sourceVersion sudah ada dan berbeda dari src. Gunakan versi baru untuk isi yang berbeda. $($_.Exception.Message)"
    }
} elseif ($Publish) {
    throw "ZIP rilis belum dibuat [$zipPath]. Jalankan Release.ps1 tanpa -Publish terlebih dahulu."
} else {
    if (!$PSCmdlet.ShouldProcess($zipPath, 'Buat ZIP rilis')) { return }
    [void][IO.Directory]::CreateDirectory($dist)
    $tempZip = Join-Path $dist ('.' + [guid]::NewGuid().ToString('N') + '.tmp')

    try {
        $zip = [IO.Compression.ZipFile]::Open($tempZip, [IO.Compression.ZipArchiveMode]::Create)
        try {
            foreach ($entry in ($sourcePaths.Keys | Sort-Object)) {
                [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $sourcePaths[$entry], $entry)
            }
        } finally {
            $zip.Dispose()
        }

        Assert-ReleaseZip $tempZip $sourceHashes
        [IO.File]::Move($tempZip, $zipPath)
    } finally {
        if ([IO.File]::Exists($tempZip)) { [IO.File]::Delete($tempZip) }
    }
}

Write-Host "ZIP $zipPath"
$zipHash = Get-ReleaseFileHash $zipPath
Write-Host "SHA-256 $zipHash"
$zipFile = Get-Item -LiteralPath $zipPath
if (!$Publish -or !$PSCmdlet.ShouldProcess("$Repository/$tag", "Unggah $($zipFile.Name) sebagai aset rilis")) { return }

$gh = Get-Command gh -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if ($null -eq $gh) { throw 'GitHub CLI (gh) diperlukan untuk publikasi.' }
$notes = "Import the $($zipFile.Name) asset into Mindustry."
$command = @('release', 'create', $tag, $zipPath, '--repo', $Repository, '--verify-tag', '--notes', $notes, '--title', "$artifactBase $tag")
if ($Draft) { $command += '--draft' }
if ($sourceVersion.Contains('-')) { $command += '--prerelease' }
Invoke-ReleaseGh $gh.Source $command "Pembuatan rilis $tag di $Repository"

$releaseJson = Invoke-ReleaseGh $gh.Source @('release', 'view', $tag, '--repo', $Repository, '--json', 'assets,url') "Pemeriksaan aset rilis $tag"
$release = ConvertFrom-Json -InputObject ($releaseJson -join [Environment]::NewLine)
$assets = @($release.assets | Where-Object { $_.name -ceq $zipFile.Name -and $_.size -eq $zipFile.Length })
if ($assets.Count -ne 1) { throw "Aset $($zipFile.Name) dengan ukuran ZIP lokal belum terverifikasi pada rilis $tag." }
$reportedDigest = $assets[0].PSObject.Properties['digest']
if ($null -ne $reportedDigest -and $reportedDigest.Value -and $reportedDigest.Value -ine "sha256:$zipHash") {
    throw "SHA-256 aset $($zipFile.Name) di GitHub berbeda dari ZIP lokal."
}
Write-Host "Aset build terverifikasi di $($release.url)"
