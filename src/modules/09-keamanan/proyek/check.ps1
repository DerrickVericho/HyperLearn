# Memeriksa exploit di test/Exploits.t.sol, lalu tambalan di src/ClubVault.sol.
# Hanya membaca hasil forge. Tidak ada filemu yang diubah.

# Menjalankan forge terhadap satu versi brankas. Hasilnya: nama tes => lulus atau tidak.
function Invoke-Vault($version, $path, $profile) {
    $env:VAULT = "${version}.sol:$version"
    $env:FOUNDRY_PROFILE = $profile
    $output = (forge test --match-path $path 2>&1 | ForEach-Object { "$_" }) -join "`n"
    $result = [ordered]@{}
    foreach ($m in [regex]::Matches($output, '(?m)^\[(PASS|FAIL).*\] (test_\w+)')) {
        $result[$m.Groups[2].Value] = $m.Groups[1].Value -eq 'PASS'
    }
    if ($result.Count -eq 0) { Write-Host $output; Write-Host 'Forge tidak menjalankan tes apa pun. Baca pesannya di atas.'; exit 1 }
    $result
}

Push-Location $PSScriptRoot
try {
    $exploits = 'test/Exploits.t.sol'
    Write-Host '1. Exploit'
    $original = Invoke-Vault 'Original' $exploits 'default'
    $safe = Invoke-Vault 'Safe' $exploits 'default'
    $holes = [ordered]@{}
    foreach ($v in 'A', 'B', 'C', 'D', 'E') { $holes[$v] = Invoke-Vault "Version$v" $exploits 'default' }
    $found = @()
    foreach ($name in $original.Keys) {
        $hits = @($holes.Keys | Where-Object { $holes[$_][$name] })
        if (-not $original[$name]) { $text = 'belum berhasil di brankas asli' }
        elseif ($safe[$name]) { $text = 'juga lulus di brankas yang aman, jadi belum membuktikan celah' }
        elseif ($hits.Count -eq 0) { $text = 'berhasil di brankas asli, tetapi tidak di brankas yang hanya punya satu celah. Mungkin memakai dua celah sekaligus, atau angkanya terlalu persis' }
        else { $text = "terbukti, celah $($hits -join ' dan ')"; $found += $hits }
        Write-Host "   ${name}: $text"
    }
    Write-Host "   Celah berbeda yang terbukti: $(@($found | Sort-Object -Unique).Count) dari 5"

    Write-Host '2. Tambalan'
    $mine = Invoke-Vault 'ClubVault' $exploits 'default'
    $open = @($mine.Keys | Where-Object { $original[$_] -and -not $safe[$_] -and $mine[$_] })
    foreach ($name in $open) { Write-Host "   $name masih berhasil di brankasmu" }
    $attacks = Invoke-Vault 'ClubVault' 'check/Attacks.t.sol' 'check'
    $closed = @($attacks.Values | Where-Object { $_ }).Count
    Write-Host "   Celah yang tertutup: $closed dari $($attacks.Count)"
    if ($closed -lt $attacks.Count -and $open.Count -eq 0 -and @($found | Sort-Object -Unique).Count -eq 5) {
        Write-Host '   Exploitmu sudah gagal semua, tetapi masih ada serangan sejenis yang berhasil. Coba angka yang jauh lebih kecil dan lebih besar, dan anggota yang keluar lebih dulu.'
    }
    $rules = Invoke-Vault 'ClubVault' 'check/Rules.t.sol' 'check'
    $before = Invoke-Vault 'Original' 'check/Rules.t.sol' 'check'
    $broken = @($rules.Keys | Where-Object { -not $rules[$_] })
    Write-Host "   Aturan README yang berjalan: $($rules.Count - $broken.Count) dari $($rules.Count)"
    # Aturan yang sudah rusak di kontrak asli menunjuk ke celahnya, jadi namanya baru disebut sesudah semua celah tertutup.
    foreach ($name in $broken) {
        if ($before[$name]) { Write-Host "   $name rusak karena perubahanmu" }
        elseif ($closed -eq $attacks.Count) { Write-Host "   $name belum berjalan" }
    }
} finally {
    Remove-Item Env:VAULT, Env:FOUNDRY_PROFILE -ErrorAction SilentlyContinue
    Pop-Location
}
