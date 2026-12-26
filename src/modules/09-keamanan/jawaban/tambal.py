# Membuat tambalan benar dan salah dari ClubVault yang rentan.
import sys,os; sys.path.insert(0,os.path.join(os.getcwd(),'..'))
from versi import *
cp=lambda *x:[y for z in x for y in z]
AMAN=versi('ABCDE')
OZ=[(RUMUS,'        shares = assets * (totalShares + 1000) / (totalAssets() + 1);\n        if (shares == 0) revert ZeroShares();\n'),(KONV,'shares * (totalAssets() + 1) / (totalShares + 1000);')]
PAS=[(RUMUS,'        shares = totalShares == 0 ? assets : assets * totalShares / totalAssets();\n')]
PAS0=[(RUMUS,PAS[0][1]+'        if (shares == 0) revert ZeroShares();\n')]
MATI=[(RUMUS,'''        if (totalShares == 0) {
            // Kept forever, so one share can never become expensive.
            totalShares = 1e6;
            shares = assets - 1e6;
        } else {
            shares = assets * totalShares / totalAssets();
        }
        if (shares == 0) revert ZeroShares();
''')]
GUARD=[('function moveShares(address to, uint256 shares) external {','function moveShares(address to, uint256 shares) external nonReentrant {')]
BACA=[(CALL_DULU,CALL_DULU.replace('held - shares','sharesOf[msg.sender] - shares'))]
TANPA_UMUR=[(SPOT,'        (uint256 price,) = feed.latest();\n        hypeAmount = assets * 1e18 / price;\n')]
BATAS=[(SPOT,D[0][1].replace('>','>='))]
MAKS=[(SPOT,D[0][1].replace('        hypeAmount','        // Whichever price pays less.\n        if (shop.price() > price) price = shop.price();\n        hypeAmount'))]
EOA=[('        uint256 held = sharesOf[msg.sender];\n        if (shares > held) revert InsufficientShares(held, shares);\n        uint256 assets','        require(msg.sender == tx.origin, "no contracts");\n        uint256 held = sharesOf[msg.sender];\n        if (shares > held) revert InsufficientShares(held, shares);\n        uint256 assets')]
TANPAOP=[('msg.sender != member && !isOperator[msg.sender][member]','msg.sender != member')]
KEDUA=[('!isOperator[msg.sender][member]','!(isOperator[member][msg.sender] || isOperator[msg.sender][member])')]
TRANSFER=[(CALL_DULU,CEI.replace('(bool ok,) = msg.sender.call{value: hypeAmount}("");\n        if (!ok) revert HypeTransferFailed();','payable(msg.sender).transfer(hypeAmount);'))]
JEDA=[('function redeem(uint256 shares, address receiver, address member) external nonReentrant','function redeem(uint256 shares, address receiver, address member) external whenNotPaused nonReentrant')]
KEATAS=[(RUMUS,'        uint256 clubPerShare = totalShares == 0 ? 1 : (totalAssets() + totalShares - 1) / totalShares;\n        shares = assets / clubPerShare;\n')]
SKALA=[(RUMUS,'        uint256 clubPerShare = totalShares == 0 ? 1e18 : totalAssets() * 1e18 / totalShares;\n        shares = assets * 1e18 / clubPerShare;\n')]
P={
'benar-virtual':AMAN,
'benar-offset-oz':cp(A,B,D,OZ),
'benar-share-mati':cp(A,B,D,MATI),
'benar-guard-di-moveShares':cp(A,GUARD,D,OZ),
'benar-baca-ulang':cp(A,BACA,D,OZ),
'benar-harga-terbesar':cp(A,B,MAKS,OZ),
'salah-tanpa-umur-harga':cp(A,B,TANPA_UMUR,OZ),
'salah-umur-tepat-satu-jam':cp(A,B,BATAS,OZ),
'salah-hanya-dompet-biasa':cp(A,EOA,D,OZ),
'salah-hapus-operator':cp(TANPAOP,B,D,OZ),
'salah-dua-arah-operator':cp(KEDUA,B,D,OZ),
'salah-pakai-transfer':cp(A,TRANSFER,D,OZ),
'salah-jeda-menutup-redeem':cp(A,B,D,OZ,JEDA),
'salah-hanya-tolak-nol':cp(A,B,D,PAS0),
'salah-bulat-ke-atas':cp(A,B,D,KEATAS),
'salah-skala-1e18':cp(A,B,D,SKALA),
}
if __name__=='__main__':
    os.makedirs('../tambalan',exist_ok=True)
    for n,r in P.items(): tulis(f'../tambalan/{n}.sol',make(n,r,False))
