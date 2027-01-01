// solo.html の始まり。#join=<部屋> なら対戦(招かれた人は kyaku-boot.js)、それ以外は始める画面
import { isKyaku } from './heya.js';
if (isKyaku()) import('./kyaku-boot.js'); else if (new URLSearchParams(location.hash.slice(1)).get('join')) import('./pl-boot.js'); else import('../gamen/hajime.js');
