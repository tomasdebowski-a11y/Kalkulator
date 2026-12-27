#!/bin/bash
# Snímky aplikace na simulátoru iPhonu 13 Pro a 12 mini.
V="$1"; APP=build/Build/Products/Debug-iphonesimulator/Kalkulator.app
DATA="const h=36e5,n=Date.now();S=Object.assign(S,{icr:10,isf:2.5,target:6,low:4,step:.5,max:15,nov39:true,accent:'#2f6fd0'});L=[{id:'a',type:'bolus',t:n-h,u:4,carbs:40,bg:6},{id:'b',type:'bolus',t:n-5*h,u:8,carbs:70,bg:8.3},{id:'c',type:'basal',t:n-14*h,u:20}];save('bc_s',S);saveL();"
snimek(){ # zařízení, název, skript
  xcrun simctl terminate $1 cz.debowski.kalkulator 2>/dev/null
  SIMCTL_CHILD_KALK_SKRIPT="$3" xcrun simctl launch $1 cz.debowski.kalkulator >/dev/null; sleep 6
  xcrun simctl io $1 screenshot "$V/$2.png" 2>/dev/null; }
for T in 13-Pro 12-mini; do
  ID=$(xcrun simctl create "s$T" com.apple.CoreSimulator.SimDeviceType.iPhone-$T)
  xcrun simctl boot $ID; xcrun simctl bootstatus $ID -b >/dev/null
  xcrun simctl status_bar $ID override --time 9:41 --batteryLevel 100 --batteryState charged
  xcrun simctl install $ID "$APP"
  snimek $ID $T-1-prvni ""
  snimek $ID $T-2-data "if(!localStorage.getItem('zk')){${DATA}localStorage.setItem('zk','1');location.reload()}else{}"
  snimek $ID $T-3-uvod ""
  snimek $ID $T-4-denik "document.querySelector('nav [data-t=tLog]').click()"
  snimek $ID $T-5-nastaveni "document.querySelector('nav [data-t=tSet]').click()"
  snimek $ID $T-6-dialog "setTimeout(()=>confirm('Opravdu změnit?\n\nZkouška dialogu.'),50)"
  snimek $ID $T-7-sdileni "share('zaloha.json','{}','application/json')"
  snimek $ID $T-8-pdf "buildReport();print()"
  snimek $ID $T-9-navod "location.href='navod.html'"
  xcrun simctl ui $ID appearance dark
  snimek $ID $T-A-tmavy ""
  xcrun simctl shutdown $ID
done
ls -la "$V"
