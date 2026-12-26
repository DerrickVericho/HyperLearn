import re
o=open('src/ClubVault.sol',encoding='utf8').read()
CEI='''        sharesOf[msg.sender] = held - shares;
        totalShares -= shares;
        club.safeTransfer(owner(), assets);
        (bool ok,) = msg.sender.call{value: hypeAmount}("");
        if (!ok) revert HypeTransferFailed();
'''
CALL_DULU='''        (bool ok,) = msg.sender.call{value: hypeAmount}("");
        if (!ok) revert HypeTransferFailed();
        sharesOf[msg.sender] = held - shares;
        totalShares -= shares;
        club.safeTransfer(owner(), assets);
'''
RUMUS='''        // One share starts at one CLUB, and is worth more after every yield.
        uint256 clubPerShare = totalShares == 0 ? 1 : totalAssets() / totalShares;
        shares = assets / clubPerShare;
'''
SPOT='''        // Live price, so members are never paid with an old one.
        hypeAmount = assets * 1e18 / shop.price();
'''
KONV='totalShares == 0 ? shares : shares * totalAssets() / totalShares;'
A=[('!isOperator[msg.sender][member]','!isOperator[member][msg.sender]')]
B=[(CALL_DULU,CEI)]
D=[(SPOT,'''        (uint256 price, uint256 updatedAt) = feed.latest();
        if (block.timestamp > updatedAt + MAX_PRICE_AGE) revert StalePrice(updatedAt);
        hypeAmount = assets * 1e18 / price;
''')]
VK=('    uint256 public constant MAX_PRICE_AGE = 1 hours;\n','    uint256 public constant MAX_PRICE_AGE = 1 hours;\n    uint256 private constant VIRTUAL = 1e15; // counted as shares and as CLUB\n')
def versi(aman):
    r=[]
    if 'A' in aman: r+=A
    if 'B' in aman: r+=B
    if 'D' in aman: r+=D
    c,e='C' in aman,'E' in aman
    if e: r+=[VK,(KONV,'shares * (totalAssets() + VIRTUAL) / (totalShares + VIRTUAL);')]
    if c and e: r+=[(RUMUS,'        shares = assets * (totalShares + VIRTUAL) / (totalAssets() + VIRTUAL);\n        if (shares == 0) revert ZeroShares();\n')]
    if c and not e: r+=[(RUMUS,'        shares = totalShares == 0 ? assets : assets * totalShares / totalAssets();\n')]
    if e and not c: r+=[(RUMUS,'''        // One share starts at one CLUB, and is worth more after every yield.
        uint256 clubPerShare = (totalAssets() + VIRTUAL) / (totalShares + VIRTUAL);
        shares = assets / clubPerShare;
''')]
    return r
def make(name,r,impor=True):
    s=o
    for a,b in r:
        assert s.count(a)==1,(name,a,s.count(a)); s=s.replace(a,b)
    if impor:
        s=s.replace('"./Interfaces.sol"','"../../src/Interfaces.sol"')
        s=s.replace('contract ClubVault ','contract %s '%name)
    return s
def tulis(p,s): open(p,'w',encoding='utf8',newline='\n').write(s)
if __name__=='__main__':
    for v in 'ABCDE': tulis(f'test/versi/Version{v}.sol',make('Version'+v,versi(set('ABCDE')-{v})))
    tulis('test/versi/Original.sol',make('Original',[])); tulis('test/versi/Safe.sol',make('Safe',versi('ABCDE')))
