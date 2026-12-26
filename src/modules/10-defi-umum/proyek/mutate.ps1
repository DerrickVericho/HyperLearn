# Memasang setiap mutasi di mutants\ satu per satu, lalu memastikan ada tes yang gagal.
if (git status --porcelain -- src test) { 'Commit dulu perubahan di src dan test.'; exit 1 }
forge test 2>$null | Out-Null
if ($LASTEXITCODE) { 'Tes harus lulus dulu tanpa mutasi. Jalankan forge test.'; exit 1 }

$lolos = 0
foreach ($p in Get-ChildItem mutants\*.patch) {
    git apply $p.FullName
    if ($LASTEXITCODE) { "TIDAK TERPASANG  $($p.Name)"; $lolos++; continue }
    try {
        forge build 2>$null | Out-Null
        if ($LASTEXITCODE) { "TIDAK DI-COMPILE $($p.Name)"; $lolos++; continue }
        $hasil = forge test 2>$null | Out-String
        if ($LASTEXITCODE -eq 0) { "LOLOS            $($p.Name)"; $lolos++; continue }
        $nama = [regex]::Matches($hasil, '(?m)^(?:\[FAIL.*\] | )((?:test|invariant)\w*)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
        "TERTANGKAP       $($p.Name): $($nama -join ', ')"
    } finally {
        git apply -R $p.FullName
        Remove-Item cache\fuzz, cache\invariant -Recurse -Force -ErrorAction SilentlyContinue
    }
}
"$lolos mutasi belum tertangkap."
exit $lolos
