'use strict';
function drawRoomCode(url){
 const box=document.getElementById('invite'),image=document.getElementById('qrImage');
 const qr=qrcode(0,'M');qr.addData(url);qr.make();
 const n=qr.getModuleCount(),side=8*(n+8),c=document.createElement('canvas');
 c.width=c.height=side;const ctx=c.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,side,side);ctx.fillStyle='#101529';
 for(let r=0;r<n;r++)for(let col=0;col<n;col++)if(qr.isDark(r,col))ctx.fillRect(32+8*col,32+8*r,8,8);
 image.src=c.toDataURL('image/png');box.hidden=false;
 document.getElementById('qrClose').onclick=()=>{box.hidden=true};
 box.onclick=e=>{if(e.target===box)box.hidden=true};
 document.getElementById('qrLink').value=url;
 document.getElementById('qrLink').onclick=e=>e.target.select()
}
