// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import {Test, console2} from "forge-std/Test.sol";
import "./CallStack.sol";
import {ClubToken, Shop} from "../src/Market.sol";
contract VisualTest is Test {
    address partner = makeAddr("partner"); address ani = makeAddr("ani");
    function test_stack() public {
        Bank[3] memory b=[Bank(new BankOneLock()),new BankTwoLocks(),new BankRecordFirst()];
        for(uint i;i<3;i++){ Club c=new Club(b[i]); BudiContract x=new BudiContract(b[i],c,partner);
            vm.deal(ani,4 ether); vm.prank(ani); b[i].deposit{value:4 ether}();
            vm.deal(address(this),2 ether); x.start{value:2 ether}();
            console2.log("versi",i); console2.log(" withdrawAll/transfer/join",x.opened(0),x.opened(1),x.opened(2));
            console2.log(" isi bank, tangan Budi",address(b[i]).balance/1e18,address(x).balance/1e18);
            console2.log(" catatan ani, budi, partner",b[i].balanceOf(ani)/1e18,b[i].balanceOf(address(x))/1e18,b[i].balanceOf(partner)/1e18);
            console2.log(" member",c.isMember(address(x)));
            uint p0=partner.balance; vm.prank(partner); try b[i].withdrawAll(){}catch{} console2.log(" partner tarik, isi bank",(partner.balance-p0)/1e18,address(b[i]).balance/1e18);
        }
    }
    receive() external payable {}
    function test_price() public {
        uint256[4] memory x=[uint256(0),10_000 ether,20_000 ether,40_000 ether];
        for(uint k=1;k<=10;k+=9) for(uint i;i<4;i++){ ClubToken t=new ClubToken(); vm.deal(address(this),10_000 ether);
            Shop s=new Shop{value:1000 ether*k}(t); t.transfer(address(s),40_000 ether*k); vm.deal(address(this),0);
            t.approve(address(s),x[i]); uint got = x[i]==0?0:s.sellClub(x[i]); uint p=s.price(); uint bought=100*p;
            uint back = got==0?0:s.sellHype{value:got}();
            console2.log("toko x, jual",k,x[i]/1e18); console2.log("  HYPE diterima (1e15), harga (1e15)",got/1e15,p/1e15); console2.log("  dari Desk (1e15), kembali (1e15)",bought/1e15,back/1e15); console2.log("  harga akhir",s.price()/1e15);
        }
    }
}
