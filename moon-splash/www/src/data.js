export const UPS=[
 {id:'tail',name:'Strong tail',txt:'Swim faster, jump higher',max:5,c:80},
 {id:'splash',name:'Clean splash',txt:'More speed from good landings',max:5,c:70},
 {id:'kick',name:'Bouncy belly',txt:'Bounce higher',max:5,c:60},
 {id:'magnet',name:'Star magnet',txt:'Stars fly to you',max:5,c:50},
 {id:'heart',name:'Big heart',txt:'One more heart',max:2,c:300}];
export const cost=(u,l)=>Math.round(u.c*Math.pow(1.7,l)/10)*10;
export const SKINS=[
 {n:'Orca',c:0,back:'#1b2340',belly:'#ffffff',patch:'#ffffff',saddle:'#8d9cc4'},
 {n:'Dolphin',c:150,back:'#3d8fe0',belly:'#e8f7ff',saddle:'#62b1f5'},
 {n:'Beluga',c:300,back:'#e9f1fb',belly:'#ffffff',saddle:'#cfdcf0'},
 {n:'Narwhal',c:500,back:'#6b7fb8',belly:'#eef2ff',saddle:'#4e5f96',horn:1,spots:'#495a92'},
 {n:'Shark',c:800,back:'#5f7686',belly:'#f4f8fa',saddle:'#516675',gills:1},
 {n:'Axolotl',c:1200,back:'#ff8fb4',belly:'#ffe3ec',saddle:'#ff7aa5',frills:'#e23b6d'},
 {n:'Koi',c:1700,back:'#ff6a2b',belly:'#fff4e6',saddle:'#ffffff',spots:'#ffffff'},
 {n:'Star whale',c:2500,back:'#2a1766',belly:'#8a5cff',saddle:'#4a2bb0',stars:1},
 {n:'Little Kraken',key:'end',how:'Reach the Moon',back:'#7a2bb0',belly:'#ffb0e6',saddle:'#b04de0',spots:'#d48aff',frills:'#ff8ad0'},
 {n:'Moon orca',key:'all',how:'Win all 60 crescents',back:'#ffd25a',belly:'#fffbe6',patch:'#ffffff',saddle:'#ffb020'}];
