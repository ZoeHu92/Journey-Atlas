'use strict';
/* 旅迹 · 内置数据（机场、航司、灵感目的地、会员计划与福利） */
/* =================== 内置数据 =================== */
const AIRPORT_DATA = `
PEK,北京首都,北京,中国,CN,40.08,116.58
PKX,北京大兴,北京,中国,CN,39.51,116.41
PVG,上海浦东,上海,中国,CN,31.14,121.81
SHA,上海虹桥,上海,中国,CN,31.20,121.34
CAN,广州白云,广州,中国,CN,23.39,113.30
SZX,深圳宝安,深圳,中国,CN,22.64,113.81
CTU,成都双流,成都,中国,CN,30.58,103.95
TFU,成都天府,成都,中国,CN,30.32,104.44
CKG,重庆江北,重庆,中国,CN,29.72,106.64
KMG,昆明长水,昆明,中国,CN,25.10,102.93
XIY,西安咸阳,西安,中国,CN,34.45,108.75
HGH,杭州萧山,杭州,中国,CN,30.23,120.43
NKG,南京禄口,南京,中国,CN,31.74,118.86
WUH,武汉天河,武汉,中国,CN,30.78,114.21
CSX,长沙黄花,长沙,中国,CN,28.19,113.22
XMN,厦门高崎,厦门,中国,CN,24.54,118.13
FOC,福州长乐,福州,中国,CN,25.93,119.66
TAO,青岛胶东,青岛,中国,CN,36.36,120.09
TSN,天津滨海,天津,中国,CN,39.12,117.35
SHE,沈阳桃仙,沈阳,中国,CN,41.64,123.48
DLC,大连周水子,大连,中国,CN,38.97,121.54
HRB,哈尔滨太平,哈尔滨,中国,CN,45.62,126.25
CGQ,长春龙嘉,长春,中国,CN,43.99,125.68
TNA,济南遥墙,济南,中国,CN,36.86,117.22
CGO,郑州新郑,郑州,中国,CN,34.52,113.84
HFE,合肥新桥,合肥,中国,CN,31.99,116.98
NNG,南宁吴圩,南宁,中国,CN,22.61,108.17
KWL,桂林两江,桂林,中国,CN,25.22,110.04
KWE,贵阳龙洞堡,贵阳,中国,CN,26.54,106.80
HAK,海口美兰,海口,中国,CN,19.93,110.46
SYX,三亚凤凰,三亚,中国,CN,18.30,109.41
URC,乌鲁木齐地窝堡,乌鲁木齐,中国,CN,43.91,87.47
LHW,兰州中川,兰州,中国,CN,36.52,103.62
LXA,拉萨贡嘎,拉萨,中国,CN,29.30,90.91
XNN,西宁曹家堡,西宁,中国,CN,36.53,102.04
INC,银川河东,银川,中国,CN,38.32,106.39
TYN,太原武宿,太原,中国,CN,37.75,112.63
SJW,石家庄正定,石家庄,中国,CN,38.28,114.70
HET,呼和浩特白塔,呼和浩特,中国,CN,40.85,111.82
NGB,宁波栎社,宁波,中国,CN,29.83,121.46
WNZ,温州龙湾,温州,中国,CN,27.91,120.85
DLU,大理凤仪,大理,中国,CN,25.65,100.32
LJG,丽江三义,丽江,中国,CN,26.68,100.25
JHG,西双版纳嘎洒,景洪,中国,CN,21.97,100.76
ZUH,珠海金湾,珠海,中国,CN,22.01,113.38
DYG,张家界荷花,张家界,中国,CN,29.10,110.44
HKG,香港国际,香港,中国香港,HK,22.31,113.91
MFM,澳门国际,澳门,中国澳门,MO,22.15,113.59
TPE,台北桃园,台北,中国台湾,TW,25.08,121.23
TSA,台北松山,台北,中国台湾,TW,25.07,121.55
KHH,高雄小港,高雄,中国台湾,TW,22.58,120.35
NRT,东京成田,东京,日本,JP,35.77,140.39
HND,东京羽田,东京,日本,JP,35.55,139.78
KIX,大阪关西,大阪,日本,JP,34.43,135.24
ITM,大阪伊丹,大阪,日本,JP,34.79,135.44
NGO,名古屋中部,名古屋,日本,JP,34.86,136.81
CTS,札幌新千岁,札幌,日本,JP,42.78,141.69
FUK,福冈,福冈,日本,JP,33.59,130.45
OKA,冲绳那霸,那霸,日本,JP,26.20,127.65
ICN,首尔仁川,首尔,韩国,KR,37.46,126.44
GMP,首尔金浦,首尔,韩国,KR,37.56,126.79
PUS,釜山金海,釜山,韩国,KR,35.18,128.94
CJU,济州,济州,韩国,KR,33.51,126.49
SIN,新加坡樟宜,新加坡,新加坡,SG,1.36,103.99
BKK,曼谷素万那普,曼谷,泰国,TH,13.69,100.75
DMK,曼谷廊曼,曼谷,泰国,TH,13.91,100.61
HKT,普吉,普吉,泰国,TH,8.11,98.32
CNX,清迈,清迈,泰国,TH,18.77,98.96
KUL,吉隆坡,吉隆坡,马来西亚,MY,2.75,101.71
BKI,亚庇,亚庇,马来西亚,MY,5.94,116.05
CGK,雅加达苏加诺-哈达,雅加达,印度尼西亚,ID,-6.13,106.66
DPS,巴厘岛伍拉·赖,巴厘岛,印度尼西亚,ID,-8.75,115.17
MNL,马尼拉,马尼拉,菲律宾,PH,14.51,121.02
CEB,宿务,宿务,菲律宾,PH,10.31,123.98
SGN,胡志明市新山一,胡志明市,越南,VN,10.82,106.65
HAN,河内内排,河内,越南,VN,21.22,105.81
DAD,岘港,岘港,越南,VN,16.04,108.20
PNH,金边,金边,柬埔寨,KH,11.55,104.84
REP,暹粒,暹粒,柬埔寨,KH,13.41,103.81
RGN,仰光,仰光,缅甸,MM,16.91,96.13
MLE,马累,马累,马尔代夫,MV,4.19,73.53
CMB,科伦坡,科伦坡,斯里兰卡,LK,7.18,79.88
DEL,新德里,新德里,印度,IN,28.56,77.10
BOM,孟买,孟买,印度,IN,19.09,72.87
KTM,加德满都,加德满都,尼泊尔,NP,27.70,85.36
DXB,迪拜,迪拜,阿联酋,AE,25.25,55.36
AUH,阿布扎比,阿布扎比,阿联酋,AE,24.43,54.65
DOH,多哈哈马德,多哈,卡塔尔,QA,25.27,51.61
IST,伊斯坦布尔,伊斯坦布尔,土耳其,TR,41.26,28.74
TLV,特拉维夫本古里安,特拉维夫,以色列,IL,32.01,34.89
CAI,开罗,开罗,埃及,EG,30.12,31.41
LHR,伦敦希思罗,伦敦,英国,GB,51.47,-0.45
LGW,伦敦盖特威克,伦敦,英国,GB,51.15,-0.19
EDI,爱丁堡,爱丁堡,英国,GB,55.95,-3.37
CDG,巴黎戴高乐,巴黎,法国,FR,49.01,2.55
ORY,巴黎奥利,巴黎,法国,FR,48.73,2.37
NCE,尼斯蔚蓝海岸,尼斯,法国,FR,43.66,7.22
FRA,法兰克福,法兰克福,德国,DE,50.04,8.56
MUC,慕尼黑,慕尼黑,德国,DE,48.35,11.79
BER,柏林勃兰登堡,柏林,德国,DE,52.37,13.50
AMS,阿姆斯特丹史基浦,阿姆斯特丹,荷兰,NL,52.31,4.76
BRU,布鲁塞尔,布鲁塞尔,比利时,BE,50.90,4.48
ZRH,苏黎世,苏黎世,瑞士,CH,47.46,8.55
GVA,日内瓦,日内瓦,瑞士,CH,46.24,6.11
VIE,维也纳,维也纳,奥地利,AT,48.11,16.57
PRG,布拉格,布拉格,捷克,CZ,50.10,14.26
BUD,布达佩斯,布达佩斯,匈牙利,HU,47.44,19.26
WAW,华沙,华沙,波兰,PL,52.17,20.97
CPH,哥本哈根,哥本哈根,丹麦,DK,55.62,12.66
ARN,斯德哥尔摩阿兰达,斯德哥尔摩,瑞典,SE,59.65,17.92
OSL,奥斯陆,奥斯陆,挪威,NO,60.19,11.10
HEL,赫尔辛基,赫尔辛基,芬兰,FI,60.32,24.96
KEF,雷克雅未克凯夫拉维克,雷克雅未克,冰岛,IS,63.99,-22.62
DUB,都柏林,都柏林,爱尔兰,IE,53.42,-6.27
MAD,马德里,马德里,西班牙,ES,40.49,-3.57
BCN,巴塞罗那,巴塞罗那,西班牙,ES,41.30,2.08
LIS,里斯本,里斯本,葡萄牙,PT,38.77,-9.13
FCO,罗马菲乌米奇诺,罗马,意大利,IT,41.80,12.25
MXP,米兰马尔彭萨,米兰,意大利,IT,45.63,8.72
VCE,威尼斯,威尼斯,意大利,IT,45.51,12.35
ATH,雅典,雅典,希腊,GR,37.94,23.94
JTR,圣托里尼,圣托里尼,希腊,GR,36.40,25.48
SVO,莫斯科谢列梅捷沃,莫斯科,俄罗斯,RU,55.97,37.41
JNB,约翰内斯堡,约翰内斯堡,南非,ZA,-26.14,28.25
CPT,开普敦,开普敦,南非,ZA,-33.97,18.60
NBO,内罗毕,内罗毕,肯尼亚,KE,-1.32,36.93
ADD,亚的斯亚贝巴,亚的斯亚贝巴,埃塞俄比亚,ET,8.98,38.80
RAK,马拉喀什,马拉喀什,摩洛哥,MA,31.61,-8.04
CMN,卡萨布兰卡,卡萨布兰卡,摩洛哥,MA,33.37,-7.59
MRU,毛里求斯,毛里求斯,毛里求斯,MU,-20.43,57.68
SEZ,塞舌尔,马埃岛,塞舌尔,SC,-4.67,55.52
JFK,纽约肯尼迪,纽约,美国,US,40.64,-73.78
EWR,纽瓦克,纽约,美国,US,40.69,-74.17
LGA,纽约拉瓜迪亚,纽约,美国,US,40.78,-73.87
BOS,波士顿洛根,波士顿,美国,US,42.36,-71.01
IAD,华盛顿杜勒斯,华盛顿,美国,US,38.95,-77.46
ORD,芝加哥奥黑尔,芝加哥,美国,US,41.98,-87.90
ATL,亚特兰大,亚特兰大,美国,US,33.64,-84.43
DFW,达拉斯沃斯堡,达拉斯,美国,US,32.90,-97.04
IAH,休斯顿,休斯顿,美国,US,29.99,-95.34
DEN,丹佛,丹佛,美国,US,39.86,-104.67
SEA,西雅图,西雅图,美国,US,47.45,-122.31
SFO,旧金山,旧金山,美国,US,37.62,-122.38
LAX,洛杉矶,洛杉矶,美国,US,33.94,-118.41
LAS,拉斯维加斯,拉斯维加斯,美国,US,36.08,-115.15
SAN,圣迭戈,圣迭戈,美国,US,32.73,-117.19
MIA,迈阿密,迈阿密,美国,US,25.80,-80.29
MCO,奥兰多,奥兰多,美国,US,28.43,-81.31
HNL,檀香山,檀香山,美国,US,21.32,-157.92
ANC,安克雷奇,安克雷奇,美国,US,61.17,-149.99
YVR,温哥华,温哥华,加拿大,CA,49.19,-123.18
YYZ,多伦多皮尔逊,多伦多,加拿大,CA,43.68,-79.63
YUL,蒙特利尔,蒙特利尔,加拿大,CA,45.47,-73.74
MEX,墨西哥城,墨西哥城,墨西哥,MX,19.44,-99.07
CUN,坎昆,坎昆,墨西哥,MX,21.04,-86.87
GRU,圣保罗瓜鲁柳斯,圣保罗,巴西,BR,-23.43,-46.47
GIG,里约热内卢,里约热内卢,巴西,BR,-22.81,-43.25
EZE,布宜诺斯艾利斯,布宜诺斯艾利斯,阿根廷,AR,-34.82,-58.54
SCL,圣地亚哥,圣地亚哥,智利,CL,-33.39,-70.79
LIM,利马,利马,秘鲁,PE,-12.02,-77.11
BOG,波哥大,波哥大,哥伦比亚,CO,4.70,-74.15
SYD,悉尼,悉尼,澳大利亚,AU,-33.95,151.18
MEL,墨尔本,墨尔本,澳大利亚,AU,-37.67,144.84
BNE,布里斯班,布里斯班,澳大利亚,AU,-27.38,153.12
PER,珀斯,珀斯,澳大利亚,AU,-31.94,115.97
CNS,凯恩斯,凯恩斯,澳大利亚,AU,-16.88,145.75
AKL,奥克兰,奥克兰,新西兰,NZ,-37.01,174.79
ZQN,皇后镇,皇后镇,新西兰,NZ,-45.02,168.74
CHC,基督城,基督城,新西兰,NZ,-43.49,172.53
NAN,楠迪,楠迪,斐济,FJ,-17.76,177.44
PPT,塔希提法阿,帕皮提,法属波利尼西亚,PF,-17.55,-149.61
GUM,关岛,关岛,关岛,GU,13.48,144.80
SPN,塞班,塞班,北马里亚纳群岛,MP,15.12,145.73
`;
const AIRLINES = {
  CA: ['中国国航', 'https://www.airchina.com.cn'], MU: ['东方航空', 'https://www.ceair.com'],
  CZ: ['南方航空', 'https://www.csair.com'], HU: ['海南航空', 'https://www.hainanairlines.com'],
  ZH: ['深圳航空', 'https://www.shenzhenair.com'], '3U': ['四川航空', 'https://www.sichuanair.com'],
  FM: ['上海航空', 'https://www.ceair.com'], MF: ['厦门航空', 'https://www.xiamenair.com'],
  HO: ['吉祥航空', 'https://www.juneyaoair.com'], '9C': ['春秋航空', 'https://www.ch.com'],
  CX: ['国泰航空', 'https://www.cathaypacific.com'], UO: ['香港快运', 'https://www.hkexpress.com'],
  HX: ['香港航空', 'https://www.hongkongairlines.com'], NX: ['澳门航空', 'https://www.airmacau.com.mo'],
  BR: ['长荣航空', 'https://www.evaair.com'], CI: ['中华航空', 'https://www.china-airlines.com'],
  JL: ['日本航空', 'https://www.jal.co.jp'], NH: ['全日空', 'https://www.ana.co.jp'],
  KE: ['大韩航空', 'https://www.koreanair.com'], OZ: ['韩亚航空', 'https://flyasiana.com'],
  SQ: ['新加坡航空', 'https://www.singaporeair.com'], TG: ['泰国国际航空', 'https://www.thaiairways.com'],
  MH: ['马来西亚航空', 'https://www.malaysiaairlines.com'], VN: ['越南航空', 'https://www.vietnamairlines.com'],
  GA: ['印尼鹰航', 'https://www.garuda-indonesia.com'], PR: ['菲律宾航空', 'https://www.philippineairlines.com'],
  AK: ['亚洲航空', 'https://www.airasia.com'], EK: ['阿联酋航空', 'https://www.emirates.com'],
  EY: ['阿提哈德航空', 'https://www.etihad.com'], QR: ['卡塔尔航空', 'https://www.qatarairways.com'],
  TK: ['土耳其航空', 'https://www.turkishairlines.com'], LH: ['汉莎航空', 'https://www.lufthansa.com'],
  LX: ['瑞士国际航空', 'https://www.swiss.com'], OS: ['奥地利航空', 'https://www.austrian.com'],
  AF: ['法国航空', 'https://www.airfrance.com'], KL: ['荷兰皇家航空', 'https://www.klm.com'],
  BA: ['英国航空', 'https://www.britishairways.com'], VS: ['维珍航空', 'https://www.virginatlantic.com'],
  AY: ['芬兰航空', 'https://www.finnair.com'], SK: ['北欧航空', 'https://www.flysas.com'],
  IB: ['西班牙国家航空', 'https://www.iberia.com'], AZ: ['ITA 航空', 'https://www.ita-airways.com'],
  UA: ['美国联合航空', 'https://www.united.com'], AA: ['美国航空', 'https://www.aa.com'],
  DL: ['达美航空', 'https://www.delta.com'], AC: ['加拿大航空', 'https://www.aircanada.com'],
  AS: ['阿拉斯加航空', 'https://www.alaskaair.com'], B6: ['捷蓝航空', 'https://www.jetblue.com'],
  WN: ['西南航空', 'https://www.southwest.com'], QF: ['澳洲航空', 'https://www.qantas.com'],
  NZ: ['新西兰航空', 'https://www.airnewzealand.com'], VA: ['维珍澳洲', 'https://www.virginaustralia.com'],
  ET: ['埃塞俄比亚航空', 'https://www.ethiopianairlines.com'],
};
const PLATFORMS = {
  '携程': 'https://www.ctrip.com', '飞猪': 'https://www.fliggy.com', '美团': 'https://www.meituan.com',
  'Trip.com': 'https://www.trip.com', 'Booking.com': 'https://www.booking.com', 'Agoda': 'https://www.agoda.com',
  'Expedia': 'https://www.expedia.com', 'Hotels.com': 'https://www.hotels.com', 'Airbnb': 'https://www.airbnb.com',
  '万豪 Marriott': 'https://www.marriott.com', '希尔顿 Hilton': 'https://www.hilton.com', '洲际 IHG': 'https://www.ihg.com',
  '凯悦 Hyatt': 'https://www.hyatt.com', '雅高 Accor': 'https://all.accor.com', '华住会': 'https://www.huazhu.com',
  '锦江': 'https://www.jinjianghotels.com', '亚朵': 'https://www.yaduo.com', '香格里拉': 'https://www.shangri-la.com',
};

const PHOTO_CREDITS = {"iceland":["Kirkjufell_in_Iceland.jpg","Anjali Kiggal","CC BY-SA 4.0"],"kyoto":["Kiyomizu.jpg","Jordy Meow","CC BY-SA 3.0"],"santorini":["Oia_sunset_-_panoramio_(2).jpg","TomasEE","CC BY 3.0"],"machupicchu":["Machu_Picchu,_2023_(012).jpg","Draceane","CC BY-SA 4.0"],"queenstown":["Milford_Sound_(New_Zealand).JPG","Maros M r a z (Maros)","CC BY-SA 3.0"],"marrakech":["Djemaa_el_Fna.jpg","Boris Macek","CC BY-SA 3.0"],"interlaken":["1_lauterbrunnen_valley_wengen_2022.jpg","Chensiyuan","CC BY-SA 4.0"],"mara":["Sunset_and_clouds_over_Maasai_Mara_savanna_landscape,_Kenya.jpg","Daniel Case","GFDL"],"istanbul":["Hagia_Sophia_(228968325).jpeg","Adli Wahid","CC BY-SA 3.0"],"kanas":["Lake_Kanas.jpg","Wang Xiaozhe and Meng Jie Taken in Jul. 2005","CC BY-SA 3.0"],"lhasa":["Potala.jpg","Ondřej Žváček","CC BY 2.5"],"yading":["Yading_National_Park_Milk_Lake.jpg","Izeberg007","CC0"],"zhangjiajie":["1_tianzishan_wulingyuan_zhangjiajie_2012.jpg","chensiyuan","CC BY-SA 4.0"],"guilin":["87318-Li-River.jpg","xiquinhosilva","CC BY 2.0"],"fjord":["Geirangerfjord_.jpg","Andreas Trepte","CC BY-SA 2.5"],"banff":["Moraine_Lake_17092005.jpg","Gorgo","Public domain"],"uyuni":["Salar_Uyuni_au01.jpg","Anouchka Unel","FAL"],"petra":["Al_Deir_Petra.JPG","Azurfrog","CC BY-SA 3.0"],"angkor":["Angkor_Wat.jpg","Bjørn Christian Tørrissen","CC BY-SA 4.0"],"grandcanyon":["Grand_Canyon_Horseshoe_Bend.jpg","Thomas Wolf, www.foto-tw.de","CC BY-SA 3.0"],"yellowstone":["Aerial_image_of_Grand_Prismatic_Spring_(view_from_the_south).jpg","Carsten Steger","CC BY-SA 4.0"],"prague":["Prague_07-2016_view_from_Lesser_Town_Tower_of_Charles_Bridge_img3.jpg","A.Savin","FAL"],"hokkaido":["Biei_Hokkaido.jpg","Jialiang Gao www.peace-on-earth.org","CC BY-SA 3.0"],"lisbon":["Torre_Belém_April_2009-4a.jpg","Alvesgaspar","CC BY-SA 3.0"],"cappadocia":["Göreme_town_and_valley_2015.JPG","MusikAnimal","CC BY-SA 4.0"]};
const NUM2A2 = {"4":"AF","8":"AL","12":"DZ","16":"AS","20":"AD","24":"AO","660":"AI","10":"AQ","28":"AG","32":"AR","51":"AM","533":"AW","36":"AU","40":"AT","31":"AZ","44":"BS","48":"BH","50":"BD","52":"BB","112":"BY","56":"BE","84":"BZ","204":"BJ","60":"BM","64":"BT","68":"BO","70":"BA","72":"BW","74":"BV","76":"BR","86":"IO","96":"BN","100":"BG","854":"BF","108":"BI","116":"KH","120":"CM","124":"CA","132":"CV","136":"KY","140":"CF","148":"TD","152":"CL","156":"CN","162":"CX","166":"CC","170":"CO","174":"KM","178":"CG","180":"CD","184":"CK","188":"CR","384":"CI","191":"HR","192":"CU","196":"CY","203":"CZ","208":"DK","262":"DJ","212":"DM","214":"DO","218":"EC","818":"EG","222":"SV","226":"GQ","232":"ER","233":"EE","231":"ET","238":"FK","234":"FO","242":"FJ","246":"FI","250":"FR","254":"GF","258":"PF","260":"TF","266":"GA","270":"GM","268":"GE","276":"DE","288":"GH","292":"GI","300":"GR","304":"GL","308":"GD","312":"GP","316":"GU","320":"GT","324":"GN","624":"GW","328":"GY","332":"HT","334":"HM","336":"VA","340":"HN","344":"HK","348":"HU","352":"IS","356":"IN","360":"ID","364":"IR","368":"IQ","372":"IE","376":"IL","380":"IT","388":"JM","392":"JP","400":"JO","398":"KZ","404":"KE","296":"KI","408":"KP","410":"KR","414":"KW","417":"KG","418":"LA","428":"LV","422":"LB","426":"LS","430":"LR","434":"LY","438":"LI","440":"LT","442":"LU","446":"MO","450":"MG","454":"MW","458":"MY","462":"MV","466":"ML","470":"MT","584":"MH","474":"MQ","478":"MR","480":"MU","175":"YT","484":"MX","583":"FM","498":"MD","492":"MC","496":"MN","500":"MS","504":"MA","508":"MZ","104":"MM","516":"NA","520":"NR","524":"NP","528":"NL","540":"NC","554":"NZ","558":"NI","562":"NE","566":"NG","570":"NU","574":"NF","580":"MP","807":"MK","578":"NO","512":"OM","586":"PK","585":"PW","275":"PS","591":"PA","598":"PG","600":"PY","604":"PE","608":"PH","612":"PN","616":"PL","620":"PT","630":"PR","634":"QA","638":"RE","642":"RO","643":"RU","646":"RW","654":"SH","659":"KN","662":"LC","666":"PM","670":"VC","882":"WS","674":"SM","678":"ST","682":"SA","686":"SN","690":"SC","694":"SL","702":"SG","703":"SK","705":"SI","90":"SB","706":"SO","710":"ZA","239":"GS","724":"ES","144":"LK","729":"SD","740":"SR","744":"SJ","748":"SZ","752":"SE","756":"CH","760":"SY","158":"TW","762":"TJ","834":"TZ","764":"TH","626":"TL","768":"TG","772":"TK","776":"TO","780":"TT","788":"TN","792":"TR","795":"TM","796":"TC","798":"TV","800":"UG","804":"UA","784":"AE","826":"GB","840":"US","581":"UM","858":"UY","860":"UZ","548":"VU","862":"VE","704":"VN","92":"VG","850":"VI","876":"WF","732":"EH","887":"YE","894":"ZM","716":"ZW","248":"AX","535":"BQ","531":"CW","831":"GG","833":"IM","832":"JE","499":"ME","652":"BL","663":"MF","688":"RS","534":"SX","728":"SS","983":"XK"};

// 旅行灵感（文字为原创简介；img 为随附照片）
const INSP = [
  { name: '冰岛环岛', country: '冰岛', cc: 'IS', lat: 64.15, lng: -21.94, tags: ['极光', '自然', '自驾'], months: [1, 2, 3, 6, 7, 8, 9, 10, 11], img: 'iceland', where: '斯奈山半岛 · 草帽山', desc: '冬天追极光，夏天沿 1 号公路环岛，冰川、瀑布和黑沙滩一路相随。' },
  { name: '京都', country: '日本', cc: 'JP', lat: 35.01, lng: 135.77, tags: ['文化', '古都', '美食'], months: [3, 4, 11, 12], img: 'kyoto', where: '清水寺', desc: '春樱秋枫，清晨的伏见稻荷和傍晚的祇园，适合慢慢走。' },
  { name: '圣托里尼', country: '希腊', cc: 'GR', lat: 36.39, lng: 25.46, tags: ['海岛', '浪漫'], months: [5, 6, 9, 10], img: 'santorini', where: '伊亚小镇的黄昏', desc: '白墙蓝顶悬在火山口上，伊亚的日落值得专程等待。' },
  { name: '马丘比丘', country: '秘鲁', cc: 'PE', lat: -13.16, lng: -72.55, tags: ['徒步', '遗迹'], months: [5, 6, 7, 8, 9], img: 'machupicchu', where: '安第斯山脉', desc: '徒步印加古道抵达云端古城，一生至少一次的朝圣。' },
  { name: '米尔福德峡湾', country: '新西兰', cc: 'NZ', lat: -44.64, lng: 167.9, tags: ['峡湾', '户外', '自驾'], months: [12, 1, 2, 3], img: 'queenstown', where: '峡湾国家公园', desc: '从皇后镇自驾穿过南岛山谷，坐船驶入雨后满是瀑布的峡湾。' },
  { name: '马拉喀什', country: '摩洛哥', cc: 'MA', lat: 31.63, lng: -7.99, tags: ['异域', '市集'], months: [3, 4, 10, 11], img: 'marrakech', where: '德吉玛广场', desc: '迷宫般的老城与香料市集，再往南走就是撒哈拉沙漠。' },
  { name: '少女峰地区', country: '瑞士', cc: 'CH', lat: 46.6, lng: 7.91, tags: ['雪山', '火车'], months: [6, 7, 8, 9, 12, 1, 2], img: 'interlaken', where: '劳特布龙嫩山谷', desc: '坐齿轮火车上少女峰，七十二道瀑布挂在山谷两侧。' },
  { name: '马赛马拉', country: '肯尼亚', cc: 'KE', lat: -1.49, lng: 35.14, tags: ['野生动物', 'Safari'], months: [7, 8, 9, 10], img: 'mara', where: '东非大草原', desc: '七到十月的动物大迁徙，角马渡河是地球上最壮观的场面之一。' },
  { name: '伊斯坦布尔', country: '土耳其', cc: 'TR', lat: 41.01, lng: 28.98, tags: ['文化', '美食', '城市'], months: [4, 5, 9, 10], img: 'istanbul', where: '圣索菲亚', desc: '横跨欧亚的千年古城，从圣索菲亚到博斯普鲁斯海峡的渡轮。' },
  { name: '卡帕多奇亚', country: '土耳其', cc: 'TR', lat: 38.64, lng: 34.83, tags: ['热气球', '奇岩'], months: [4, 5, 6, 9, 10], img: 'cappadocia', where: '格雷梅', desc: '清晨坐热气球飘过精灵烟囱，晚上住进岩洞酒店。' },
  { name: '喀纳斯', country: '中国', cc: 'CN', lat: 48.7, lng: 87.02, tags: ['秋色', '自驾', '自然'], months: [9, 10], img: 'kanas', where: '新疆 · 喀纳斯湖', desc: '九月底的金色白桦林与碧绿湖水，北疆最美的季节。' },
  { name: '拉萨', country: '中国', cc: 'CN', lat: 29.65, lng: 91.12, tags: ['高原', '信仰'], months: [5, 6, 7, 8, 9, 10], img: 'lhasa', where: '布达拉宫', desc: '布达拉宫、大昭寺的转经人，再去纳木错看星空。' },
  { name: '稻城亚丁', country: '中国', cc: 'CN', lat: 28.44, lng: 100.35, tags: ['雪山', '徒步'], months: [9, 10], img: 'yading', where: '牛奶海', desc: '三座神山与牛奶海，秋天的彩林是川西的巅峰。' },
  { name: '张家界', country: '中国', cc: 'CN', lat: 29.12, lng: 110.48, tags: ['奇峰', '自然'], months: [4, 5, 9, 10], img: 'zhangjiajie', where: '武陵源 · 天子山', desc: '云雾里的石英砂岩峰林，天门山的玻璃栈道考验胆量。' },
  { name: '桂林阳朔', country: '中国', cc: 'CN', lat: 24.78, lng: 110.49, tags: ['山水', '骑行'], months: [4, 5, 6, 9, 10], img: 'guilin', where: '漓江', desc: '漓江竹筏、遇龙河骑行，水墨画般的喀斯特山水。' },
  { name: '挪威峡湾', country: '挪威', cc: 'NO', lat: 62.1, lng: 7.09, tags: ['峡湾', '自然', '火车'], months: [6, 7, 8], img: 'fjord', where: '盖朗厄尔峡湾', desc: '从卑尔根出发，坐弗洛姆铁路和游船深入峡湾。' },
  { name: '班夫', country: '加拿大', cc: 'CA', lat: 51.32, lng: -116.18, tags: ['湖泊', '雪山', '自驾'], months: [6, 7, 8, 9], img: 'banff', where: '梦莲湖', desc: '梦莲湖和路易斯湖的冰川蓝，冰原大道堪称最美公路。' },
  { name: '乌尤尼盐沼', country: '玻利维亚', cc: 'BO', lat: -20.13, lng: -67.49, tags: ['天空之镜', '摄影'], months: [1, 2, 3], img: 'uyuni', where: '安第斯高原', desc: '雨季的盐沼变成巨大镜面，旱季则是一望无际的白色六边形。' },
  { name: '佩特拉', country: '约旦', cc: 'JO', lat: 30.33, lng: 35.44, tags: ['遗迹', '沙漠'], months: [3, 4, 5, 10, 11], img: 'petra', where: '代尔修道院', desc: '玫瑰色的岩石古城，再去瓦迪拉姆夜宿火星般的红色沙漠。' },
  { name: '吴哥窟', country: '柬埔寨', cc: 'KH', lat: 13.41, lng: 103.87, tags: ['遗迹'], months: [11, 12, 1, 2], img: 'angkor', where: '吴哥寺', desc: '在吴哥寺前等一场日出，塔普伦寺的古树缠绕石墙。' },
  { name: '马蹄湾 · 美西环线', country: '美国', cc: 'US', lat: 36.88, lng: -111.51, tags: ['自驾', '荒野'], months: [4, 5, 9, 10], img: 'grandcanyon', where: '亚利桑那州', desc: '羚羊谷、马蹄湾、纪念碑谷，一路是红色的荒野大片。' },
  { name: '黄石国家公园', country: '美国', cc: 'US', lat: 44.43, lng: -110.59, tags: ['国家公园', '自然'], months: [6, 7, 8, 9], img: 'yellowstone', where: '大棱镜温泉', desc: '间歇泉、大棱镜温泉和野牛群，世界上第一个国家公园。' },
  { name: '布拉格', country: '捷克', cc: 'CZ', lat: 50.08, lng: 14.44, tags: ['古城', '城市'], months: [5, 9, 12], img: 'prague', where: '查理大桥与小城区', desc: '查理大桥上的晨雾，圣诞市集时的老城广场最有氛围。' },
  { name: '北海道', country: '日本', cc: 'JP', lat: 43.59, lng: 142.47, tags: ['花田', '雪', '温泉'], months: [1, 2, 7, 8, 12], img: 'hokkaido', where: '美瑛', desc: '七月美瑛和富良野的花田，冬天的粉雪和露天温泉。' },
  { name: '里斯本', country: '葡萄牙', cc: 'PT', lat: 38.72, lng: -9.14, tags: ['城市', '海滨'], months: [3, 4, 5, 9, 10], img: 'lisbon', where: '贝伦塔', desc: '黄色电车爬坡，蛋挞和法朵，欧洲大陆最西端就在附近。' },
  { name: '马尔代夫', country: '马尔代夫', cc: 'MV', lat: 3.2, lng: 73.22, tags: ['海岛', '潜水', '蜜月'], months: [1, 2, 3, 4, 11, 12], desc: '一岛一酒店，透明的海水里和魔鬼鱼、鲸鲨同游。' },
  { name: '巴黎', country: '法国', cc: 'FR', lat: 48.86, lng: 2.35, tags: ['城市', '艺术', '美食'], months: [4, 5, 6, 9, 10], desc: '卢浮宫与奥赛的艺术，左岸咖啡馆和塞纳河的黄昏。' },
  { name: '托斯卡纳', country: '意大利', cc: 'IT', lat: 43.77, lng: 11.26, tags: ['艺术', '美食', '葡萄酒'], months: [4, 5, 6, 9, 10], desc: '文艺复兴的摇篮，开车穿过丝柏小路去酒庄。' },
  { name: '罗瓦涅米', country: '芬兰', cc: 'FI', lat: 66.5, lng: 25.73, tags: ['极光', '圣诞', '冰雪'], months: [12, 1, 2, 3], desc: '北极圈上的圣诞老人村，玻璃屋里躺着等极光。' },
  { name: '大理 · 洱海', country: '中国', cc: 'CN', lat: 25.61, lng: 100.27, tags: ['慢生活', '湖泊'], months: [3, 4, 5, 10, 11, 12], desc: '苍山洱海之间骑行发呆，古城里晒太阳喝咖啡。' },
  { name: '哈尔滨', country: '中国', cc: 'CN', lat: 45.8, lng: 126.53, tags: ['冰雪', '城市'], months: [12, 1, 2], desc: '冰雪大世界和中央大街，零下三十度的童话城市。' },
  { name: '纽约', country: '美国', cc: 'US', lat: 40.71, lng: -74.01, tags: ['城市', '博物馆'], months: [4, 5, 9, 10, 12], desc: '百老汇、大都会博物馆、中央公园，永远逛不完的城市。' },
  { name: '南极半岛', country: '南极洲', cc: 'AQ', lat: -64.8, lng: -62.8, tags: ['极地', '探险'], months: [11, 12, 1, 2, 3], desc: '从乌斯怀亚乘探险船穿越德雷克海峡，与企鹅、冰山相遇。' },
  { name: '安纳布尔纳', country: '尼泊尔', cc: 'NP', lat: 28.6, lng: 83.95, tags: ['徒步', '雪山'], months: [3, 4, 10, 11], desc: '从博卡拉出发走 ABC 大本营线，近距离仰望八千米雪峰。' },
  { name: '斯里兰卡', country: '斯里兰卡', cc: 'LK', lat: 7.29, lng: 80.64, tags: ['茶园', '火车', '海岛'], months: [1, 2, 3, 4, 12], desc: '坐高山火车穿过茶园，从康提一路到南部海滩看鲸鱼。' },
];
const SPOTS = INSP.filter(i => i.img);

/* ---------- 英文数据 ---------- */
const AIRPORT_EN = Object.fromEntries('PEK:Beijing|PKX:Beijing|PVG:Shanghai|SHA:Shanghai|CAN:Guangzhou|SZX:Shenzhen|CTU:Chengdu|TFU:Chengdu|CKG:Chongqing|KMG:Kunming|XIY:Xi\'an|HGH:Hangzhou|NKG:Nanjing|WUH:Wuhan|CSX:Changsha|XMN:Xiamen|FOC:Fuzhou|TAO:Qingdao|TSN:Tianjin|SHE:Shenyang|DLC:Dalian|HRB:Harbin|CGQ:Changchun|TNA:Jinan|CGO:Zhengzhou|HFE:Hefei|NNG:Nanning|KWL:Guilin|KWE:Guiyang|HAK:Haikou|SYX:Sanya|URC:Urumqi|LHW:Lanzhou|LXA:Lhasa|XNN:Xining|INC:Yinchuan|TYN:Taiyuan|SJW:Shijiazhuang|HET:Hohhot|NGB:Ningbo|WNZ:Wenzhou|DLU:Dali|LJG:Lijiang|JHG:Jinghong|ZUH:Zhuhai|DYG:Zhangjiajie|HKG:Hong Kong|MFM:Macau|TPE:Taipei|TSA:Taipei|KHH:Kaohsiung|NRT:Tokyo|HND:Tokyo|KIX:Osaka|ITM:Osaka|NGO:Nagoya|CTS:Sapporo|FUK:Fukuoka|OKA:Naha|ICN:Seoul|GMP:Seoul|PUS:Busan|CJU:Jeju|SIN:Singapore|BKK:Bangkok|DMK:Bangkok|HKT:Phuket|CNX:Chiang Mai|KUL:Kuala Lumpur|BKI:Kota Kinabalu|CGK:Jakarta|DPS:Bali|MNL:Manila|CEB:Cebu|SGN:Ho Chi Minh City|HAN:Hanoi|DAD:Da Nang|PNH:Phnom Penh|REP:Siem Reap|RGN:Yangon|MLE:Malé|CMB:Colombo|DEL:New Delhi|BOM:Mumbai|KTM:Kathmandu|DXB:Dubai|AUH:Abu Dhabi|DOH:Doha|IST:Istanbul|TLV:Tel Aviv|CAI:Cairo|LHR:London|LGW:London|EDI:Edinburgh|CDG:Paris|ORY:Paris|NCE:Nice|FRA:Frankfurt|MUC:Munich|BER:Berlin|AMS:Amsterdam|BRU:Brussels|ZRH:Zurich|GVA:Geneva|VIE:Vienna|PRG:Prague|BUD:Budapest|WAW:Warsaw|CPH:Copenhagen|ARN:Stockholm|OSL:Oslo|HEL:Helsinki|KEF:Reykjavik|DUB:Dublin|MAD:Madrid|BCN:Barcelona|LIS:Lisbon|FCO:Rome|MXP:Milan|VCE:Venice|ATH:Athens|JTR:Santorini|SVO:Moscow|JNB:Johannesburg|CPT:Cape Town|NBO:Nairobi|ADD:Addis Ababa|RAK:Marrakech|CMN:Casablanca|MRU:Mauritius|SEZ:Mahé|JFK:New York|EWR:New York|LGA:New York|BOS:Boston|IAD:Washington|ORD:Chicago|ATL:Atlanta|DFW:Dallas|IAH:Houston|DEN:Denver|SEA:Seattle|SFO:San Francisco|LAX:Los Angeles|LAS:Las Vegas|SAN:San Diego|MIA:Miami|MCO:Orlando|HNL:Honolulu|ANC:Anchorage|YVR:Vancouver|YYZ:Toronto|YUL:Montreal|MEX:Mexico City|CUN:Cancún|GRU:São Paulo|GIG:Rio de Janeiro|EZE:Buenos Aires|SCL:Santiago|LIM:Lima|BOG:Bogotá|SYD:Sydney|MEL:Melbourne|BNE:Brisbane|PER:Perth|CNS:Cairns|AKL:Auckland|ZQN:Queenstown|CHC:Christchurch|NAN:Nadi|PPT:Papeete|GUM:Guam|SPN:Saipan'.split('|').map(x => x.split(':')));
const AIRLINE_EN = Object.fromEntries('CA:Air China|MU:China Eastern|CZ:China Southern|HU:Hainan Airlines|ZH:Shenzhen Airlines|3U:Sichuan Airlines|FM:Shanghai Airlines|MF:Xiamen Airlines|HO:Juneyao Air|9C:Spring Airlines|CX:Cathay Pacific|UO:HK Express|HX:Hong Kong Airlines|NX:Air Macau|BR:EVA Air|CI:China Airlines|JL:Japan Airlines|NH:ANA|KE:Korean Air|OZ:Asiana Airlines|SQ:Singapore Airlines|TG:Thai Airways|MH:Malaysia Airlines|VN:Vietnam Airlines|GA:Garuda Indonesia|PR:Philippine Airlines|AK:AirAsia|EK:Emirates|EY:Etihad|QR:Qatar Airways|TK:Turkish Airlines|LH:Lufthansa|LX:SWISS|OS:Austrian Airlines|AF:Air France|KL:KLM|BA:British Airways|VS:Virgin Atlantic|AY:Finnair|SK:SAS|IB:Iberia|AZ:ITA Airways|UA:United Airlines|AA:American Airlines|DL:Delta|AC:Air Canada|AS:Alaska Airlines|B6:JetBlue|WN:Southwest|QF:Qantas|NZ:Air New Zealand|VA:Virgin Australia|ET:Ethiopian Airlines'.split('|').map(x => x.split(':')));
const PLATFORM_EN = { '携程': 'Ctrip', '飞猪': 'Fliggy', '美团': 'Meituan', '万豪 Marriott': 'Marriott', '希尔顿 Hilton': 'Hilton', '洲际 IHG': 'IHG', '凯悦 Hyatt': 'Hyatt', '雅高 Accor': 'Accor', '华住会': 'H World', '锦江': 'Jinjiang', '亚朵': 'Atour', '香格里拉': 'Shangri-La' };
const PROGRAM_EN = {
  phoenix: ['Air China PhoenixMiles', ['Standard', 'Silver', 'Gold', 'Platinum', 'Lifetime Platinum']], eastern: ['China Eastern Miles', ['Standard', 'Silver', 'Gold', 'Platinum']],
  pearl: ['China Southern Sky Pearl Club', ['Standard', 'Silver', 'Gold', 'Diamond']], fortune: ['Hainan Airlines Fortune Wings Club', ['Standard', 'Silver', 'Gold', 'Platinum']],
  juneyao: ['Juneyao Air Club', ['Standard', 'Silver', 'Gold', 'Platinum']], cathay: ['Cathay (Asia Miles)', ['Green', 'Silver', 'Gold', 'Diamond']],
  krisflyer: ['Singapore Airlines KrisFlyer'], ana: ['ANA Mileage Club', ['Member', 'Bronze', 'Platinum', 'Diamond']], jal: ['JAL Mileage Bank', ['Member', 'Crystal', 'Sapphire', 'JGC Premier', 'Diamond']],
  skypass: ['Korean Air SKYPASS', ['Member', 'Morning Calm', 'Morning Calm Premium', 'Million Miler']], skywards: ['Emirates Skywards'], privilege: ['Qatar Airways Privilege Club'],
  milesmore: ['Miles & More'], flyingblue: ['Flying Blue'], executive: ['British Airways Executive Club'], mileageplus: ['United MileagePlus'], skymiles: ['Delta SkyMiles'],
  aadvantage: ['American AAdvantage'], milesmiles: ['Turkish Airlines Miles&Smiles'],
  bonvoy: ['Marriott Bonvoy', ['Member', 'Silver Elite', 'Gold Elite', 'Platinum Elite', 'Titanium Elite', 'Ambassador Elite']], hilton: ['Hilton Honors', ['Member', 'Silver', 'Gold', 'Diamond']],
  ihg: ['IHG One Rewards', ['Club', 'Silver Elite', 'Gold Elite', 'Platinum Elite', 'Diamond Elite']], hyatt: ['World of Hyatt', ['Member', 'Discoverist', 'Explorist', 'Globalist']],
  accor: ['ALL - Accor Live Limitless'], shangrila: ['Shangri-La Circle', ['Member', 'Gold', 'Jade', 'Diamond']], huazhu: ['H World Rewards (Huazhu)', ['Star', 'Silver', 'Gold', 'Platinum']],
  atour: ['Atour A-Card', ['Member', 'Silver', 'Gold', 'Platinum', 'Diamond']], jinjiang: ['Jinjiang WeHotel', ['Classic', 'Silver', 'Gold', 'Platinum']],
};
const progName = p => (isEN() && PROGRAM_EN[p.key] ? PROGRAM_EN[p.key][0] : p.name);
const progTiers = p => (isEN() && PROGRAM_EN[p.key]?.[1] ? PROGRAM_EN[p.key][1] : p.tiers);
const TAG_EN = { '极光': 'Aurora', '自然': 'Nature', '自驾': 'Road trip', '文化': 'Culture', '古都': 'Old capital', '美食': 'Food', '海岛': 'Islands', '浪漫': 'Romance', '徒步': 'Hiking', '遗迹': 'Ruins', '峡湾': 'Fjords', '户外': 'Outdoors', '异域': 'Exotic', '市集': 'Markets', '雪山': 'Mountains', '火车': 'Train', '野生动物': 'Wildlife', 'Safari': 'Safari', '城市': 'City', '热气球': 'Balloons', '奇岩': 'Rock formations', '秋色': 'Autumn colours', '高原': 'Plateau', '信仰': 'Faith', '奇峰': 'Peaks', '山水': 'Landscapes', '骑行': 'Cycling', '湖泊': 'Lakes', '天空之镜': 'Mirror sky', '摄影': 'Photography', '沙漠': 'Desert', '国家公园': 'National parks', '荒野': 'Wilderness', '古城': 'Old town', '花田': 'Flower fields', '雪': 'Snow', '温泉': 'Hot springs', '潜水': 'Diving', '蜜月': 'Honeymoon', '艺术': 'Art', '葡萄酒': 'Wine', '圣诞': 'Christmas', '冰雪': 'Ice & snow', '慢生活': 'Slow travel', '博物馆': 'Museums', '极地': 'Polar', '探险': 'Expedition', '茶园': 'Tea', '海滨': 'Seaside', '建筑': 'Architecture', '复古': 'Retro', '音乐': 'Music', '秘境': 'Hidden gem', '瑜伽': 'Yoga', '度假': 'Resort', '游轮': 'Cruise' };
const tagL = t => (isEN() ? TAG_EN[t] || t : t);
// 与 INSP 一一对应：[英文名, 照片地点, 简介]
const INSP_EN = [
  ['Iceland Ring Road', 'Snæfellsnes · Kirkjufell', 'Chase the northern lights in winter, or drive Route 1 in summer past glaciers, waterfalls and black-sand beaches.'],
  ['Kyoto', 'Kiyomizu-dera', 'Cherry blossoms in spring, maple leaves in autumn, and quiet mornings at Fushimi Inari and evenings in Gion.'],
  ['Santorini', 'Sunset in Oia', 'White houses and blue domes on the rim of a volcano; the Oia sunset is worth the wait.'],
  ['Machu Picchu', 'The Andes', 'Hike the Inca Trail to the citadel in the clouds — a once-in-a-lifetime pilgrimage.'],
  ['Milford Sound', 'Fiordland National Park', 'Drive from Queenstown through South Island valleys, then cruise a fjord lined with waterfalls after the rain.'],
  ['Marrakech', 'Jemaa el-Fnaa', 'A maze of a medina and spice souks, with the Sahara just to the south.'],
  ['Jungfrau Region', 'Lauterbrunnen Valley', 'Ride the cog railway up the Jungfrau and walk a valley lined with 72 waterfalls.'],
  ['Maasai Mara', 'East African savanna', 'The great migration from July to October; wildebeest crossing the river is one of nature\'s great sights.'],
  ['Istanbul', 'Hagia Sophia', 'A thousand-year city on two continents, from Hagia Sophia to the ferries on the Bosphorus.'],
  ['Cappadocia', 'Göreme', 'Float over fairy chimneys in a hot-air balloon at dawn, then sleep in a cave hotel.'],
  ['Kanas', 'Xinjiang · Kanas Lake', 'Golden birch forests and jade-green water in late September, the best season in northern Xinjiang.'],
  ['Lhasa', 'Potala Palace', 'The Potala Palace, pilgrims circling the Jokhang, then stars over Namtso Lake.'],
  ['Daocheng Yading', 'Milk Lake', 'Three sacred peaks and the Milk Lake; autumn colours here are the highlight of western Sichuan.'],
  ['Zhangjiajie', 'Wulingyuan · Tianzi Mountain', 'Sandstone pillars in the mist, and a glass walkway on Tianmen Mountain to test your nerve.'],
  ['Guilin & Yangshuo', 'Li River', 'Bamboo rafts on the Li River and cycling along the Yulong River through ink-painting karst scenery.'],
  ['Norwegian Fjords', 'Geirangerfjord', 'Start in Bergen and go deep into the fjords on the Flåm Railway and by boat.'],
  ['Banff', 'Moraine Lake', 'The glacier blue of Moraine Lake and Lake Louise; the Icefields Parkway may be the world\'s most beautiful road.'],
  ['Salar de Uyuni', 'Altiplano', 'In the rainy season the salt flat becomes a giant mirror; in the dry season, endless white hexagons.'],
  ['Petra', 'The Monastery (Ad Deir)', 'A rose-coloured city carved in rock, then a night in the Mars-like red desert of Wadi Rum.'],
  ['Angkor Wat', 'Angkor Wat temple', 'Wait for sunrise in front of Angkor Wat, and see ancient trees wrapped around Ta Prohm\'s walls.'],
  ['Horseshoe Bend & the Southwest', 'Arizona', 'Antelope Canyon, Horseshoe Bend and Monument Valley — red wilderness all the way.'],
  ['Yellowstone', 'Grand Prismatic Spring', 'Geysers, the Grand Prismatic Spring and bison herds in the world\'s first national park.'],
  ['Prague', 'Charles Bridge and the Lesser Town', 'Morning mist on Charles Bridge; the Old Town Square is magical at the Christmas market.'],
  ['Hokkaido', 'Biei', 'Flower fields of Biei and Furano in July, powder snow and outdoor hot springs in winter.'],
  ['Lisbon', 'Belém Tower', 'Yellow trams up the hills, custard tarts and fado, with Europe\'s westernmost point nearby.'],
  ['Maldives', '', 'One island, one resort, and crystal water to swim with manta rays and whale sharks.'],
  ['Paris', '', 'Art at the Louvre and the Orsay, Left Bank cafés and dusk along the Seine.'],
  ['Tuscany', '', 'The cradle of the Renaissance; drive cypress-lined roads to the wineries.'],
  ['Rovaniemi', '', 'Santa Claus Village on the Arctic Circle; watch for the aurora from a glass igloo.'],
  ['Dali & Erhai Lake', '', 'Cycle between the Cangshan Mountains and Erhai Lake, then sit in the sun in the old town.'],
  ['Harbin', '', 'The Ice and Snow World and Central Street — a fairy-tale city at minus thirty.'],
  ['New York', '', 'Broadway, the Met and Central Park — a city you never finish exploring.'],
  ['Antarctic Peninsula', '', 'Cross the Drake Passage from Ushuaia on an expedition ship to meet penguins and icebergs.'],
  ['Annapurna', '', 'Trek from Pokhara to Annapurna Base Camp and look up at 8,000-metre peaks.'],
  ['Sri Lanka', '', 'Ride the hill-country train through tea estates, then head south from Kandy to watch whales.'],
];
const inspL = i => {
  if (!isEN()) return i;
  const e = INSP_EN[INSP.indexOf(i)] || [];
  return { ...i, name: e[0] || i.name, country: regionName(i.cc) || i.country, where: e[1] || i.where, desc: e[2] || i.desc, zhName: i.name };
};
const unitL = u => (isEN() ? ({ '里程': 'miles', '积分': 'points', '点数': 'points' }[u] || u || 'points') : (u || '积分'));

// 联盟成员（用于统计联盟航段）
const ALLIANCES = {
  '星空联盟': ['CA', 'ZH', 'NH', 'SQ', 'TG', 'LH', 'LX', 'OS', 'SN', 'UA', 'AC', 'TK', 'NZ', 'ET', 'OZ', 'BR', 'AI', 'SK', 'TP', 'LO', 'MS', 'SA', 'OU', 'A3', 'CM', 'AV'],
  '天合联盟': ['MU', 'FM', 'MF', 'KE', 'AF', 'KL', 'DL', 'VN', 'GA', 'CI', 'AM', 'AR', 'KQ', 'ME', 'SV', 'RO', 'UX', 'VS'],
  '寰宇一家': ['CX', 'JL', 'BA', 'AA', 'QR', 'QF', 'AY', 'IB', 'MH', 'AS', 'RJ', 'UL', 'AT', 'FJ', 'WY'],
};
// 常见会员计划：key, 名称, 类型, 承运人/品牌关键词, 联盟, 等级(低→高), 官网
const PROGRAMS = [
  ['phoenix', '国航凤凰知音', 'airline', ['CA', 'ZH'], '星空联盟', ['普通卡', '银卡', '金卡', '白金卡', '终身白金卡'], 'https://www.airchina.com.cn', ['凤凰知音', 'PhoenixMiles', '国航']],
  ['eastern', '东航东方万里行', 'airline', ['MU', 'FM'], '天合联盟', ['普通卡', '银卡', '金卡', '白金卡'], 'https://www.ceair.com', ['东方万里行', 'Eastern Miles', '东航']],
  ['pearl', '南航明珠俱乐部', 'airline', ['CZ'], '', ['普通卡', '银卡', '金卡', '钻石卡'], 'https://www.csair.com', ['明珠', 'Sky Pearl', '南航']],
  ['fortune', '海航金鹏俱乐部', 'airline', ['HU', 'JD', 'GS', '8L'], '', ['普通卡', '银卡', '金卡', '白金卡'], 'https://www.hainanairlines.com', ['金鹏', 'Fortune Wings', '海航']],
  ['juneyao', '吉祥航空会员', 'airline', ['HO'], '', ['普通卡', '银卡', '金卡', '白金卡'], 'https://www.juneyaoair.com', ['吉祥']],
  ['cathay', '国泰会员（亚洲万里通）', 'airline', ['CX'], '寰宇一家', ['绿卡', '银卡', '金卡', '钻石卡'], 'https://www.cathaypacific.com', ['Cathay', '国泰', 'Asia Miles', '亚洲万里通', '马可孛罗']],
  ['krisflyer', '新航 KrisFlyer', 'airline', ['SQ'], '星空联盟', ['KrisFlyer', 'Elite Silver', 'Elite Gold', 'PPS Club'], 'https://www.singaporeair.com', ['KrisFlyer', '新航', '新加坡航空']],
  ['ana', '全日空 ANA Mileage Club', 'airline', ['NH'], '星空联盟', ['普通会员', 'Bronze', 'Platinum', 'Diamond'], 'https://www.ana.co.jp', ['ANA', '全日空']],
  ['jal', '日航 JAL Mileage Bank', 'airline', ['JL'], '寰宇一家', ['普通会员', 'Crystal', 'Sapphire', 'JGC Premier', 'Diamond'], 'https://www.jal.co.jp', ['JAL', '日航', '日本航空']],
  ['skypass', '大韩航空 SKYPASS', 'airline', ['KE'], '天合联盟', ['普通会员', 'Morning Calm', 'Morning Calm Premium', 'Million Miler'], 'https://www.koreanair.com', ['SKYPASS', '大韩']],
  ['skywards', '阿联酋 Skywards', 'airline', ['EK'], '', ['Blue', 'Silver', 'Gold', 'Platinum'], 'https://www.emirates.com', ['Skywards', '阿联酋']],
  ['privilege', '卡塔尔 Privilege Club', 'airline', ['QR'], '寰宇一家', ['Burgundy', 'Silver', 'Gold', 'Platinum'], 'https://www.qatarairways.com', ['Privilege Club', '卡塔尔']],
  ['milesmore', '汉莎 Miles & More', 'airline', ['LH', 'LX', 'OS', 'SN'], '星空联盟', ['Member', 'Frequent Traveller', 'Senator', 'HON Circle'], 'https://www.miles-and-more.com', ['Miles & More', 'Miles&More', '汉莎']],
  ['flyingblue', '法荷航 Flying Blue', 'airline', ['AF', 'KL'], '天合联盟', ['Explorer', 'Silver', 'Gold', 'Platinum', 'Ultimate'], 'https://www.flyingblue.com', ['Flying Blue', '蓝天飞行', '法航', '荷航']],
  ['executive', '英航 Executive Club', 'airline', ['BA'], '寰宇一家', ['Blue', 'Bronze', 'Silver', 'Gold'], 'https://www.britishairways.com', ['Executive Club', '英航']],
  ['mileageplus', '美联航 MileagePlus', 'airline', ['UA'], '星空联盟', ['Member', 'Premier Silver', 'Premier Gold', 'Premier Platinum', 'Premier 1K'], 'https://www.united.com', ['MileagePlus', '美联航']],
  ['skymiles', '达美 SkyMiles', 'airline', ['DL'], '天合联盟', ['Member', 'Silver Medallion', 'Gold Medallion', 'Platinum Medallion', 'Diamond Medallion'], 'https://www.delta.com', ['SkyMiles', '达美']],
  ['aadvantage', '美航 AAdvantage', 'airline', ['AA'], '寰宇一家', ['Member', 'Gold', 'Platinum', 'Platinum Pro', 'Executive Platinum'], 'https://www.aa.com', ['AAdvantage', '美国航空']],
  ['milesmiles', '土航 Miles&Smiles', 'airline', ['TK'], '星空联盟', ['Classic', 'Classic Plus', 'Elite', 'Elite Plus'], 'https://www.turkishairlines.com', ['Miles&Smiles', '土耳其航空', '土航']],
  ['bonvoy', '万豪旅享家 Marriott Bonvoy', 'hotel', ['万豪', 'Marriott', '丽思', 'Ritz', '瑞吉', 'St. Regis', 'W酒店', 'W Hotel', '喜来登', 'Sheraton', '威斯汀', 'Westin', 'JW', '艾美', 'Le Meridien', '万丽', 'Renaissance', '万怡', 'Courtyard', '雅乐轩', 'Aloft', '福朋', 'Four Points', '豪华精选', 'Luxury Collection', 'EDITION', '傲途格', 'Autograph', '源宿', '臻品之选'], '', ['会员', '银卡', '金卡', '白金卡', '钛金卡', '大使'], 'https://www.marriott.com', ['Bonvoy', '旅享家', '万豪']],
  ['hilton', '希尔顿荣誉客会 Hilton Honors', 'hotel', ['希尔顿', 'Hilton', '康莱德', 'Conrad', '华尔道夫', 'Waldorf', '逸林', 'DoubleTree', '欢朋', 'Hampton', '嘉悦里', 'Canopy', 'LXR', '格芮', 'Curio', '花园酒店', 'Garden Inn'], '', ['会员', '银卡', '金卡', '钻石卡'], 'https://www.hilton.com', ['Hilton Honors', '荣誉客会', '希尔顿']],
  ['ihg', 'IHG 优悦会 One Rewards', 'hotel', ['洲际', 'InterContinental', 'IHG', '皇冠假日', 'Crowne Plaza', '假日', 'Holiday Inn', '英迪格', 'Indigo', '金普顿', 'Kimpton', '华邑', 'HUALUXE', '丽晶', 'Regent', '六善', 'Six Senses', 'voco', '逸衡', 'EVEN', '智选'], '', ['俱乐部会员', '银卡精英', '金卡精英', '白金精英', '钻石精英'], 'https://www.ihg.com', ['One Rewards', '优悦会', 'IHG', '洲际']],
  ['hyatt', '凯悦天地 World of Hyatt', 'hotel', ['凯悦', 'Hyatt', '柏悦', 'Park Hyatt', '君悦', 'Grand Hyatt', '安达仕', 'Andaz', '阿丽拉', 'Alila', '凯悦嘉轩', '凯悦嘉寓', '逸扉', 'Thompson'], '', ['会员', '探索者', '冒险家', '环球客'], 'https://www.hyatt.com', ['World of Hyatt', '凯悦天地', '凯悦']],
  ['accor', '雅高 ALL 心悦界', 'hotel', ['雅高', 'Accor', '索菲特', 'Sofitel', '诺富特', 'Novotel', '美居', 'Mercure', '美爵', '铂尔曼', 'Pullman', '费尔蒙', 'Fairmont', '莱佛士', 'Raffles', '瑞士酒店', 'Swissotel', '美憬阁', 'MGallery', '宜必思', 'ibis', '悦椿', '悦榕'], '', ['Classic', 'Silver', 'Gold', 'Platinum', 'Diamond'], 'https://all.accor.com', ['ALL', 'Accor', '雅高', '心悦界']],
  ['shangrila', '香格里拉会', 'hotel', ['香格里拉', 'Shangri-La', '嘉里', 'Kerry', 'JEN'], '', ['会员', '金级', '翡翠级', '钻石级'], 'https://www.shangri-la.com', ['Shangri-La Circle', '香格里拉会', '贵宾金环会', 'Golden Circle']],
  ['huazhu', '华住会', 'hotel', ['华住', '全季', '汉庭', '桔子', '漫心', '美仑', '禧玥', '花间堂', '城际', '海友', '星程', '你好'], '', ['星会员', '银会员', '金会员', '铂金会员'], 'https://www.huazhu.com', ['华住会', '华住']],
  ['atour', '亚朵 A-Card', 'hotel', ['亚朵', 'Atour', '轻居', 'ZHOTEL'], '', ['注册会员', '银卡', '金卡', '铂金卡', '钻石卡'], 'https://www.yaduo.com', ['亚朵']],
  ['jinjiang', '锦江 WeHotel', 'hotel', ['锦江', '维也纳', '麗枫', '丽枫', '喆啡', '希岸', '康铂', '7天', '锦江之星'], '', ['普卡', '银卡', '金卡', '铂金卡'], 'https://www.jinjianghotels.com', ['WeHotel', '锦江']],
].map(([key, name, kind, match, alliance, tiers, site, alias]) => ({ key, name, kind, match, alliance, tiers, site, alias: [...alias, ...(PROGRAM_EN[key] ? [PROGRAM_EN[key][0]] : [])] }));
const programByKey = k => PROGRAMS.find(p => p.key === k);

/* ---------- 会籍福利（常见权益，具体以官网最新条款为准） ---------- */
const ALLIANCE_PERKS = {
  'star-silver': ['星空联盟银卡', ['在星空联盟成员航司订座时优先候补', '机场优先候补']],
  'star-gold': ['星空联盟金卡', ['乘坐星空联盟成员航司国际航班可进贵宾休息室，可带 1 位同行旅客', '商务舱柜台优先值机', '优先登机', '额外免费托运行李', '行李优先送达']],
  'st-elite': ['天合联盟精英', ['优先值机', '优先登机', '额外免费托运行李', '订座优先候补、机场优先候补', '优先选座']],
  'st-plus': ['天合联盟超级精英', ['乘坐天合联盟成员航司国际航班可进贵宾休息室，可带 1 位同行旅客', '优先值机、优先登机', '额外免费托运行李、行李优先', '航班满座时的订座保障（需提前一定时间）', '部分机场快速安检 / 边检通道']],
  'ow-ruby': ['寰宇一家红宝石', ['商务舱柜台值机', '优先选座 / 预选座位', '订座与机场优先候补']],
  'ow-sapphire': ['寰宇一家蓝宝石', ['乘坐寰宇一家成员航司国际航班可进商务舱休息室，可带 1 位同行旅客', '商务舱柜台值机', '优先登机', '额外免费托运行李']],
  'ow-emerald': ['寰宇一家绿宝石', ['可进头等舱休息室（部分机场国内航班也可）', '头等舱柜台值机', '部分机场快速安检通道', '优先登机、行李优先', '额外免费托运行李']],
};
// 航司等级 → 联盟等级（正则按等级名称匹配，先匹配高等级）
const AIR_TIER_MAP = {
  phoenix: [[/白金|金卡|gold|platinum/i, 'star-gold'], [/银卡|silver/i, 'star-silver']],
  eastern: [[/白金|金卡|gold|platinum/i, 'st-plus'], [/银卡|silver/i, 'st-elite']],
  cathay: [[/钻石|diamond/i, 'ow-emerald'], [/金卡|gold/i, 'ow-sapphire'], [/银卡|silver/i, 'ow-ruby']],
  krisflyer: [[/pps|gold|金/i, 'star-gold'], [/silver|银/i, 'star-silver']],
  ana: [[/diamond|platinum|钻石|白金/i, 'star-gold'], [/bronze|铜/i, 'star-silver']],
  jal: [[/diamond|jgc|钻石/i, 'ow-emerald'], [/sapphire|蓝宝石/i, 'ow-sapphire'], [/crystal|水晶/i, 'ow-ruby']],
  skypass: [[/premium|million/i, 'st-plus'], [/morning calm/i, 'st-elite']],
  privilege: [[/platinum|白金/i, 'ow-emerald'], [/gold|金/i, 'ow-sapphire'], [/silver|银/i, 'ow-ruby']],
  milesmore: [[/senator|hon/i, 'star-gold'], [/frequent/i, 'star-silver']],
  flyingblue: [[/gold|platinum|ultimate|金|白金/i, 'st-plus'], [/silver|银/i, 'st-elite']],
  executive: [[/gold|金/i, 'ow-emerald'], [/silver|银/i, 'ow-sapphire'], [/bronze|铜/i, 'ow-ruby']],
  mileageplus: [[/gold|platinum|1k|金|白金/i, 'star-gold'], [/silver|银/i, 'star-silver']],
  skymiles: [[/gold|platinum|diamond|金|白金|钻石/i, 'st-plus'], [/silver|银/i, 'st-elite']],
  aadvantage: [[/platinum pro|executive/i, 'ow-emerald'], [/platinum|白金/i, 'ow-sapphire'], [/gold|金/i, 'ow-ruby']],
  milesmiles: [[/elite/i, 'star-gold'], [/classic plus/i, 'star-silver']],
};
const HOTEL_PERKS = {
  bonvoy: [
    [/大使|ambassador/i, ['钛金卡全部权益', '专属大使服务', 'Your24：自选 24 小时入住 / 退房时段（视房态）', '需全年 100 晚并满足消费门槛']],
    [/钛金|titanium/i, ['积分奖励 +75%', '白金卡全部权益', '48 小时房间保证', '年度选择礼遇', '需全年 75 晚']],
    [/白金|platinum/i, ['积分奖励 +50%', '保证延迟退房至 16:00（度假村、会议型酒店等除外）', '房型升级可至部分套房（视房态）', '行政酒廊（如酒店设有）', '欢迎礼遇：早餐 / 积分 / 礼品三选一（因品牌而异）', '年度选择礼遇', '需全年 50 晚']],
    [/金卡|gold/i, ['积分奖励 +25%', '延迟退房至 14:00（视房态）', '升级至更好的房型（视房态，不含套房）', '欢迎礼遇积分', '需全年 25 晚']],
    [/银卡|silver/i, ['积分奖励 +10%', '优先延迟退房（视房态）', '需全年 10 晚']],
  ],
  hilton: [
    [/钻石|diamond/i, ['积分奖励 +100%', '行政酒廊（如酒店设有）', '房型升级可至一居室套房（视房态）', '每日餐饮礼遇', '48 小时房间保证', '积分兑换住 5 晚第 5 晚免费', '需全年 60 晚或 30 次入住']],
    [/金卡|gold/i, ['积分奖励 +80%', '每日餐饮礼遇（多数地区为早餐或餐饮抵用金）', '房型升级（视房态，最高至行政楼层）', '积分兑换住 5 晚第 5 晚免费', '需全年 40 晚或 20 次入住']],
    [/银卡|silver/i, ['积分奖励 +20%', '积分兑换住 5 晚第 5 晚免费', '需全年 10 晚或 4 次入住']],
  ],
  ihg: [
    [/钻石|diamond/i, ['积分奖励 +100%', '可选欢迎礼遇（部分品牌可选早餐）', '房型升级（视房态）', '延迟退房', '需全年 70 晚']],
    [/白金|platinum/i, ['积分奖励 +60%', '房型升级（视房态）', '提前入住、延迟退房（视房态）', '需全年 40 晚']],
    [/金卡|gold/i, ['积分奖励 +40%', '欢迎饮品或积分', '延迟退房（视房态）', '需全年 20 晚']],
    [/银卡|silver/i, ['积分奖励 +20%', '延迟退房（视房态）', '需全年 10 晚']],
  ],
  hyatt: [
    [/环球客|globalist/i, ['积分奖励 +30%', '每日免费早餐或行政酒廊', '升级至标准套房（视房态）', '保证延迟退房至 16:00（部分酒店除外）', '积分兑换住宿免收度假村费', '需全年 60 晚']],
    [/冒险家|explorist/i, ['积分奖励 +20%', '升级至更好房型，含行政楼层（视房态）', '延迟退房至 14:00（视房态）', '需全年 30 晚']],
    [/探索者|discoverist/i, ['积分奖励 +10%', '升级至更好房型（视房态）', '延迟退房至 14:00（视房态）', '需全年 10 晚']],
  ],
};
// 无联盟航司、其他酒店集团：按等级给出通用权益
const GENERIC_AIR = { 2: ['优先值机', '额外免费托运行李', '里程累积奖励'], 3: ['优先值机、优先登机', '贵宾休息室', '额外免费托运行李、行李优先', '里程累积奖励'], 4: ['贵宾休息室（可带同行旅客）', '优先值机、优先登机、行李优先', '额外免费托运行李', '升舱礼遇或更高里程奖励'] };
const GENERIC_HOTEL = { 2: ['积分奖励', '延迟退房（视房态）'], 3: ['积分奖励', '房型升级（视房态）', '延迟退房', '欢迎礼遇'], 4: ['较高的积分奖励', '免费早餐或行政酒廊', '套房升级（视房态）', '保证延迟退房'] };
// 英文版福利（与中文列表一一对应）
const ALLIANCE_PERKS_EN = {
  'star-silver': ['Star Alliance Silver', ['Priority reservations waitlisting on Star Alliance airlines', 'Priority airport standby']],
  'star-gold': ['Star Alliance Gold', ['Lounge access on international Star Alliance flights, plus 1 guest', 'Priority check-in at business-class counters', 'Priority boarding', 'Extra checked baggage allowance', 'Priority baggage handling']],
  'st-elite': ['SkyTeam Elite', ['Priority check-in', 'Priority boarding', 'Extra checked baggage allowance', 'Priority reservations waitlisting and airport standby', 'Preferred seating']],
  'st-plus': ['SkyTeam Elite Plus', ['Lounge access on international SkyTeam flights, plus 1 guest', 'Priority check-in and boarding', 'Extra baggage and priority baggage handling', 'Guaranteed reservations on full flights (booked in advance)', 'Fast-track security / immigration at some airports']],
  'ow-ruby': ['oneworld Ruby', ['Business-class check-in', 'Preferred / pre-reserved seating', 'Priority waitlisting and standby']],
  'ow-sapphire': ['oneworld Sapphire', ['Business lounge access on international oneworld flights, plus 1 guest', 'Business-class check-in', 'Priority boarding', 'Extra checked baggage allowance']],
  'ow-emerald': ['oneworld Emerald', ['First-class lounge access (also on some domestic flights)', 'First-class check-in', 'Fast-track security at some airports', 'Priority boarding and baggage', 'Extra checked baggage allowance']],
};
const HOTEL_PERKS_EN = {
  bonvoy: [['All Titanium benefits', 'Dedicated Ambassador service', 'Your24: choose your own 24-hour check-in/out window (subject to availability)', 'Needs 100 nights a year plus a spend threshold'],
    ['+75% bonus points', 'All Platinum benefits', '48-hour room guarantee', 'Annual Choice Benefit', 'Needs 75 nights a year'],
    ['+50% bonus points', 'Guaranteed 4pm late checkout (excludes resorts, convention hotels, etc.)', 'Upgrades including select suites (subject to availability)', 'Club lounge access where available', 'Welcome gift: breakfast / points / amenity (varies by brand)', 'Annual Choice Benefit', 'Needs 50 nights a year'],
    ['+25% bonus points', '2pm late checkout (subject to availability)', 'Enhanced room upgrade (subject to availability, excludes suites)', 'Welcome gift points', 'Needs 25 nights a year'],
    ['+10% bonus points', 'Priority late checkout (subject to availability)', 'Needs 10 nights a year']],
  hilton: [['+100% bonus points', 'Executive lounge access where available', 'Upgrades up to a one-bedroom suite (subject to availability)', 'Daily food & beverage credit', '48-hour room guarantee', '5th reward night free', 'Needs 60 nights or 30 stays a year'],
    ['+80% bonus points', 'Daily food & beverage credit (breakfast in many regions)', 'Room upgrade up to executive floor (subject to availability)', '5th reward night free', 'Needs 40 nights or 20 stays a year'],
    ['+20% bonus points', '5th reward night free', 'Needs 10 nights or 4 stays a year']],
  ihg: [['+100% bonus points', 'Choice of welcome amenity (breakfast at some brands)', 'Room upgrade (subject to availability)', 'Late checkout', 'Needs 70 nights a year'],
    ['+60% bonus points', 'Room upgrade (subject to availability)', 'Early check-in and late checkout (subject to availability)', 'Needs 40 nights a year'],
    ['+40% bonus points', 'Welcome drink or points', 'Late checkout (subject to availability)', 'Needs 20 nights a year'],
    ['+20% bonus points', 'Late checkout (subject to availability)', 'Needs 10 nights a year']],
  hyatt: [['+30% bonus points', 'Daily breakfast or club lounge access', 'Upgrade to a standard suite (subject to availability)', 'Guaranteed 4pm late checkout (some hotels excluded)', 'No resort fees on award stays', 'Needs 60 nights a year'],
    ['+20% bonus points', 'Preferred room upgrade incl. club floor (subject to availability)', '2pm late checkout (subject to availability)', 'Needs 30 nights a year'],
    ['+10% bonus points', 'Preferred room upgrade (subject to availability)', '2pm late checkout (subject to availability)', 'Needs 10 nights a year']],
};
const GENERIC_AIR_EN = { 2: ['Priority check-in', 'Extra checked baggage', 'Bonus miles'], 3: ['Priority check-in and boarding', 'Lounge access', 'Extra baggage and priority baggage handling', 'Bonus miles'], 4: ['Lounge access with a guest', 'Priority check-in, boarding and baggage', 'Extra checked baggage', 'Upgrade benefits or higher bonus miles'] };
const GENERIC_HOTEL_EN = { 2: ['Bonus points', 'Late checkout (subject to availability)'], 3: ['Bonus points', 'Room upgrade (subject to availability)', 'Late checkout', 'Welcome amenity'], 4: ['Higher bonus points', 'Free breakfast or club lounge', 'Suite upgrade (subject to availability)', 'Guaranteed late checkout'] };
function perksFor(m) {
  const p = programByKey(m.programKey), tier = String(m.tier || '');
  if (!tier) return null;
  if (p && AIR_TIER_MAP[p.key]) {
    const hit = AIR_TIER_MAP[p.key].find(([re]) => re.test(tier));
    if (hit) {
      const [title, items] = (isEN() ? ALLIANCE_PERKS_EN : ALLIANCE_PERKS)[hit[1]];
      const top = /白金|platinum|diamond|钻石|pps|1k|executive|ultimate|hon/i.test(tier);
      return { title: TL(`${tier}（相当于${title}）`, `${tier} (equivalent to ${title})`), items: [...items, ...(top ? [TL(`${p.name.split(/\s/)[0]}本航司的额外专属礼遇（如升舱、更高里程奖励等）`, 'Extra perks from the airline itself (upgrades, bonus miles, etc.)')] : [])], generic: false };
    }
    return null;
  }
  if (p && HOTEL_PERKS[p.key]) {
    const idx = HOTEL_PERKS[p.key].findIndex(([re]) => re.test(tier));
    return idx < 0 ? null : { title: tier, items: isEN() && HOTEL_PERKS_EN[p.key] ? HOTEL_PERKS_EN[p.key][idx] : HOTEL_PERKS[p.key][idx][1], generic: false };
  }
  const r = Math.min(tierRank(m), 4);
  if (r < 2) return null;
  const items = (m.kind === 'hotel' ? (isEN() ? GENERIC_HOTEL_EN : GENERIC_HOTEL) : m.kind === 'airline' ? (isEN() ? GENERIC_AIR_EN : GENERIC_AIR) : null)?.[r];
  return items ? { title: tier, items, generic: true } : null;
}
const PERKS_PROMPT = m => `请列出「${m.program}」会员计划「${m.tier}」等级的主要会员福利（8 条以内，每条 30 字以内，中文），以及获得或保级该等级的条件。只回复 JSON：{"benefits":["福利"],"requirement":"获得或保级条件"}。不确定的内容不要写。`;
function guessProgram(name, kind) {
  const n = String(name || '').toLowerCase(); if (!n) return null;
  return PROGRAMS.find(p => (!kind || p.kind === kind) && (p.name.toLowerCase() === n || p.alias.some(a => n.includes(a.toLowerCase())) || n.includes(p.name.toLowerCase())))
    || PROGRAMS.find(p => p.alias.some(a => n.includes(a.toLowerCase())));
}

