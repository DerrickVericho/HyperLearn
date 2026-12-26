// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Dasar {
    uint256 public d = 1;

    event Lewat(string kontrak);

    function jalan() public virtual {
        emit Lewat("Dasar");
    }
}

contract Kiri is Dasar {
    uint256 public ki = 2;

    function jalan() public virtual override {
        emit Lewat("Kiri");
        super.jalan();
    }
}

contract Kanan is Dasar {
    uint256 public ka = 3;

    function jalan() public virtual override {
        emit Lewat("Kanan");
        super.jalan();
    }
}

contract Bawah is Kiri, Kanan {
    uint256 public b = 4;

    function jalan() public override(Kiri, Kanan) {
        emit Lewat("Bawah");
        super.jalan();
    }
}
