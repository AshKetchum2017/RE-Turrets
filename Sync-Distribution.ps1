#Requires -Version 5.1
<#
.SYNOPSIS
Sinkronkan branch distribution dari ZIP publik yang sudah dibuat.
.EXAMPLE
.\Sync-Distribution.ps1 -Push
.EXAMPLE
.\Sync-Distribution.ps1 -Push -SetDefault -WhatIf
#>
[CmdletBinding(SupportsShouldProcess)]
param(
    [switch]$Push,
    [switch]$SetDefault,
    [switch]$PrepareRelease
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-DistributionGit {
    param([string]$Directory, [string[]]$Arguments, [string[]]$InputLines)

    $ErrorActionPreference = 'Continue'
    if ($PSBoundParameters.ContainsKey('InputLines')) {
        $OutputEncoding = [Text.UTF8Encoding]::new($false)
        $output = @($InputLines | & $gitCommand.Source -C $Directory @Arguments 2>&1)
    } else {
        $output = @(& $gitCommand.Source -C $Directory @Arguments 2>&1)
    }
    if ($LASTEXITCODE -ne 0) { throw "git $($Arguments[0]) gagal.`n$($output -join [Environment]::NewLine)" }
    $output | ForEach-Object { $_.ToString() }
}

if ($SetDefault -and !$Push) { throw 'Gunakan -SetDefault bersama -Push.' }
if ($PrepareRelease -and $Push) { throw 'Gunakan -PrepareRelease untuk menyiapkan commit sebelum push.' }

$repoDir = (Get-Item -LiteralPath $PSScriptRoot).FullName
$gitCommand = Get-Command git -CommandType Application -ErrorAction Stop | Select-Object -First 1
$gitRoot = Invoke-DistributionGit -Directory $repoDir -Arguments @('rev-parse', '--show-toplevel')
if ([IO.Path]::GetFullPath($gitRoot) -ine $repoDir) { throw 'Jalankan dari checkout RE-Turrets.' }

$branch = 'distribution'
$branchRef = "refs/heads/$branch"
$trackingRef = "refs/remotes/origin/$branch"
$worktree = Invoke-DistributionGit -Directory $repoDir -Arguments @('for-each-ref', '--format=%(worktreepath)', $branchRef)
if ($worktree -and !$PrepareRelease) { throw "Branch $branch sedang di-checkout di [$worktree]." }

if ($SetDefault) {
    $pushUrl = Invoke-DistributionGit -Directory $repoDir -Arguments @('remote', 'get-url', '--push', 'origin')
    if ($pushUrl -notmatch '^(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)(?<slug>[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+?)(?:\.git)?/?$') {
        throw 'Opsi -SetDefault memerlukan remote origin di GitHub.com.'
    }
    $githubRepo = $Matches['slug']
    $ghCommand = Get-Command gh -CommandType Application -ErrorAction Stop | Select-Object -First 1
}

$package = & (Join-Path $repoDir 'Release.ps1') -VerifyPublic
$fileName = [IO.Path]::GetFileName($package.Path)
if (!$PrepareRelease) { Write-Output "ZIP publik terverifikasi [$fileName] dengan $($package.Hashes.Count) file." }

if (!$PSCmdlet.ShouldProcess($branchRef, "Sinkronkan dari $fileName")) {
    if ($WhatIfPreference -and $Push) {
        [void]$PSCmdlet.ShouldProcess("origin/$branch", "Push $branch")
        if ($SetDefault) { [void]$PSCmdlet.ShouldProcess($githubRepo, "Jadikan $branch sebagai default branch") }
    }
    return
}

$localTip = Invoke-DistributionGit -Directory $repoDir -Arguments @('for-each-ref', '--format=%(objectname)', $branchRef)
$remoteTip = $null
if ($Push -or $PrepareRelease) {
    $remoteMatch = Invoke-DistributionGit -Directory $repoDir -Arguments @('ls-remote', '--heads', 'origin', $branchRef)
    if ($remoteMatch) {
        $null = Invoke-DistributionGit -Directory $repoDir -Arguments @('fetch', '--no-tags', 'origin', "${branchRef}:$trackingRef")
        $remoteTip = Invoke-DistributionGit -Directory $repoDir -Arguments @('rev-parse', $trackingRef)
    }
} else {
    $remoteTip = Invoke-DistributionGit -Directory $repoDir -Arguments @('for-each-ref', '--format=%(objectname)', $trackingRef)
}

$parentRef = if ($remoteTip -and ($PrepareRelease -or !$localTip)) { $trackingRef } elseif ($localTip -and !$PrepareRelease) { $branchRef } else { $null }
if (!$PrepareRelease -and $localTip -and $remoteTip -and $localTip -cne $remoteTip) {
    $count = Invoke-DistributionGit -Directory $repoDir -Arguments @('rev-list', '--left-right', '--count', "$localTip...$remoteTip")
    $ahead, $behind = $count -split '\s+'
    if ([int]$ahead -gt 0 -and [int]$behind -gt 0) {
        throw "Riwayat $branch lokal dan origin/$branch bercabang. Periksa riwayat sebelum sinkronisasi."
    }
    if ([int]$behind -gt 0) { $parentRef = $trackingRef }
}

$tempParent = (Get-Item -LiteralPath ([IO.Path]::GetTempPath())).FullName
$tempName = 're-turrets-distribution-' + [guid]::NewGuid().ToString('N')
$tempDir = Join-Path $tempParent $tempName
$payload = Join-Path $tempDir 'payload'
$stagingRepo = Join-Path $tempDir 'git'
[void][IO.Directory]::CreateDirectory($tempDir)
try {
    # Gunakan indeks terpisah agar isi ZIP tersalin tanpa filter dan checkout pengguna tetap utuh.
    [IO.Compression.ZipFile]::ExtractToDirectory($package.Path, $payload)
    $paths = @($package.Hashes.Keys | Sort-Object)
    $filePaths = foreach ($path in $paths) {
        $sourceFile = Join-Path $payload $path
        if ((Get-FileHash -LiteralPath $sourceFile -Algorithm SHA256).Hash -cne $package.Hashes[$path]) {
            throw "Isi ZIP berubah setelah verifikasi [$path]."
        }
        $sourceFile
    }

    $null = Invoke-DistributionGit -Directory $tempDir -Arguments @('init', '--quiet', $stagingRepo)
    $blobs = @(Invoke-DistributionGit -Directory $stagingRepo -Arguments @('hash-object', '-w', '--no-filters', '--stdin-paths') -InputLines $filePaths)
    if ($blobs.Count -ne $paths.Count) { throw 'Jumlah objek Git berbeda dari jumlah file ZIP.' }
    $entries = for ($i = 0; $i -lt $paths.Count; $i++) { "100644 $($blobs[$i])`t$($paths[$i])" }
    # Pipa PowerShell 5.1 memakai CRLF. Beri Git daftar berakhiran NUL agar nama file dibaca utuh.
    $indexInput = Join-Path $tempDir 'index-input'
    $indexError = Join-Path $tempDir 'index-error'
    [IO.File]::WriteAllBytes($indexInput, [Text.Encoding]::UTF8.GetBytes(($entries -join "`0") + "`0"))
    $indexProcess = Start-Process -FilePath $gitCommand.Source -WorkingDirectory $stagingRepo `
        -ArgumentList @('update-index', '-z', '--index-info') -RedirectStandardInput $indexInput `
        -RedirectStandardError $indexError -WindowStyle Hidden -Wait -PassThru
    if ($indexProcess.ExitCode -ne 0) { throw "git update-index gagal.`n$(Get-Content -LiteralPath $indexError -Raw)" }
    $indexed = @(Invoke-DistributionGit -Directory $stagingRepo -Arguments @('ls-files'))
    if ($indexed.Count -ne $paths.Count) { throw 'Jumlah file di indeks Git berbeda dari ZIP publik.' }
    $tree = Invoke-DistributionGit -Directory $stagingRepo -Arguments @('write-tree')

    $parent = $null
    $parentTree = $null
    if ($parentRef) {
        $null = Invoke-DistributionGit -Directory $stagingRepo -Arguments @('fetch', '--quiet', '--no-tags', $repoDir, $parentRef)
        $parent = Invoke-DistributionGit -Directory $stagingRepo -Arguments @('rev-parse', 'FETCH_HEAD')
        $parentTree = Invoke-DistributionGit -Directory $stagingRepo -Arguments @('rev-parse', "${parent}^{tree}")
    }

    if ($tree -ceq $parentTree) {
        $commit = $parent
    } else {
        $authorName = Invoke-DistributionGit -Directory $repoDir -Arguments @('config', '--get', 'user.name')
        $authorEmail = Invoke-DistributionGit -Directory $repoDir -Arguments @('config', '--get', 'user.email')
        $commitArgs = @('-c', "user.name=$authorName", '-c', "user.email=$authorEmail", 'commit-tree', $tree, '-m', "Distribusi $fileName")
        if ($parent) { $commitArgs += @('-p', $parent) }
        $commit = Invoke-DistributionGit -Directory $stagingRepo -Arguments $commitArgs
    }

    if ($PrepareRelease) {
        # Simpan objek yang diperlukan untuk tag tanpa memindahkan branch distribution lokal.
        $null = Invoke-DistributionGit -Directory $repoDir -Arguments @('fetch', '--quiet', '--no-tags', $stagingRepo, $commit)
    } elseif ($commit -cne $localTip) {
        Invoke-DistributionGit -Directory $stagingRepo -Arguments @('push', '--quiet', $repoDir, "${commit}:$branchRef")
    }
    if (!$PrepareRelease) { Write-Output "Branch $branch siap pada $commit." }
} finally {
    $target = Get-Item -LiteralPath $tempDir
    if ($target.Name -ceq $tempName -and $target.Parent.FullName -ieq $tempParent -and
        !($target.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        Remove-Item -LiteralPath $target.FullName -Recurse -Force
    }
}

if ($PrepareRelease) {
    [pscustomobject]@{ Commit = $commit; RemoteTip = $remoteTip }
    return
}

if ($Push -and $PSCmdlet.ShouldProcess("origin/$branch", "Push $branch")) {
    Invoke-DistributionGit -Directory $repoDir -Arguments @('push', 'origin', "${branchRef}:$branchRef")
    if ($SetDefault -and $PSCmdlet.ShouldProcess($githubRepo, "Jadikan $branch sebagai default branch")) {
        & $ghCommand.Source repo edit $githubRepo --default-branch $branch
        if ($LASTEXITCODE -ne 0) { throw "Gagal menjadikan $branch sebagai default branch di $githubRepo." }
    }
}
