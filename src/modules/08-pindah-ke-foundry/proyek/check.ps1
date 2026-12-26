# Menjalankan tesmu terhadap HypeJar yang benar, lalu terhadap setiap versi rusak di test/salah.
$versions = @('HypeJar') + @(Get-ChildItem "$PSScriptRoot\test\salah\*.sol" | ForEach-Object { $_.BaseName })
Push-Location $PSScriptRoot
try {
    foreach ($v in $versions) {
        $env:JAR = "${v}.sol:$v"
        # Di versi rusak, forge juga menulis catatan kegagalan ke stderr. Itu tidak dibutuhkan di sini.
        if ($v -eq 'HypeJar') { $output = forge test } else { $output = forge test 2>$null }
        $green = $LASTEXITCODE -eq 0
        if ($v -eq 'HypeJar') {
            if (-not $green) {
                $output
                Write-Host 'Tesmu belum lulus di kontrak yang benar. Perbaiki ini dulu.'
                exit 1
            }
            Write-Host 'HypeJar: lulus, seperti seharusnya'
        } elseif ($green) {
            Write-Host "${v}: LOLOS. Belum ada tesmu yang gagal di versi ini."
        } else {
            $names = [regex]::Matches(($output -join "`n"), '\[FAIL.*\] ((test|testFuzz|invariant)_\w+)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
            Write-Host "${v}: tertangkap oleh $($names -join ', ')"
        }
    }
    # Kegagalan yang disimpan forge di atas berasal dari versi rusak, jadi tidak perlu diingat.
    Remove-Item cache\fuzz, cache\invariant -Recurse -ErrorAction SilentlyContinue
} finally {
    Remove-Item Env:JAR -ErrorAction SilentlyContinue
    Pop-Location
}
