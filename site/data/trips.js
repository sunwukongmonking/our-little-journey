// 所有内容都在这一个文件里。照片文件名 ↔ 文案：见「素材/<日期>/<编号>.txt」。
export default {
  letter: {
    to: "小敏：",
    paragraphs: [
      "生日快乐！",
      "从五月二十号在滨海机场等你的那班 G54009 开始，我大概就一直在偷偷期待今天了。",
      "五月在天津，八月一起去了长沙和重庆，十一月又回到天津。洪崖洞的灯、海洋馆的鱼、辣得冒汗的火锅，还有你在我身边笑的样子，我都记得。",
      "翻着这些照片才发现，原来和你在一起，连等很久、吃一顿饭、在太阳底下喊热，都变成了舍不得忘的事。新的一岁，也要一起好好吃饭，好好看风景。以后还有很多地方，我想牵着你的手一起去。",
      "生日快乐，小敏。",
    ],
    signature: "土土土",
    date: "2026.12.22",
  },
  overviewTitle: "我们走过的地方",
  overviewSubtitle: "点一座城市，翻开那几天",
  cities: [
    {
      id: "tianjin",
      name: "天津",
      dateLabel: "2026.05.20 · 11.08",
      overview: { x: 0.6498, y: 0.3617, side: "right" },
      map: "assets/maps/tianjin.jpg",
      spots: [
        {
          id: "airport",
          name: "滨海机场",
          dateLabel: "2026.05.20",
          x: 0.855, y: 0.535,
          photos: [
            {
              src: "assets/photos/tianjin/airport-01.webp",
              alt: "手机上的航班地图截图，显示 G54009 正飞向天津滨海机场附近",
              caption: "G54009，这是你的航班号，我这时就在这等你落地",
            },
          ],
        },
        {
          id: "cauc",
          name: "中国民航大学",
          dateLabel: "2026.05.20",
          x: 0.79, y: 0.625,
          photos: [
            {
              src: "assets/photos/tianjin/cauc-01.webp",
              alt: "黑色外套的胸口别着一枚粉色小发卡",
              caption: "我到学校下车后，看着这个纪念品小发卡，以为以后没有机会再见了。可惜，那天我十分胆小，这是我相册里唯二的两张照片了",
            },
          ],
        },
        {
          id: "west-station",
          name: "天津西站",
          dateLabel: "2026.11.08",
          x: 0.165, y: 0.425,
          photos: [
            {
              src: "assets/photos/tianjin/west-station-01.webp",
              alt: "雨天车窗玻璃上，小敏用手指画下的小涂鸦",
              caption: "天才画家小敏之作",
            },
          ],
        },
        {
          id: "tianjin-ifc",
          name: "天津国金大厦",
          dateLabel: "2026.11.08",
          x: 0.33, y: 0.56,
          photos: [
            {
              src: "assets/photos/tianjin/tianjin-ifc-01.webp",
              alt: "两只沾着白泥的手一起捧着一件刚捏好的陶瓷小作品",
              caption: "天才陶艺艺术家小敏捏的一个，呃，，，还是自己看吧hhh",
            },
          ],
        },
        {
          id: "tianjin-eye",
          name: "天津之眼",
          dateLabel: "2026.11.08",
          x: 0.24, y: 0.485,
          photos: [
            {
              src: "assets/photos/tianjin/tianjin-eye-01.webp",
              alt: "夜晚的天津之眼摩天轮倒映在海河上，一只手伸向远处夜景",
              caption: "终于圆了上次来天津没拍的遗憾了，好看捏",
            },
          ],
        },
      ],
    },
    {
      id: "changsha",
      name: "长沙",
      dateLabel: "2026.08.22 – 08.25",
      overview: { x: 0.6008, y: 0.563, side: "right" },
      map: "assets/maps/changsha.jpg",
      spots: [
        {
          id: "benluobo",
          name: "笨萝卜餐厅",
          dateLabel: "2026.08.22",
          x: 0.375, y: 0.61,
          photos: [
            {
              src: "assets/photos/changsha/benluobo-01.webp",
              alt: "餐桌对面坐着穿蓝色针织衫的人，桌上铺着白桌布",
              caption: "长沙第一天见面后的第一顿饭，紧紧张张",
            },
            {
              src: "assets/photos/changsha/benluobo-02.webp",
              alt: "一桌热气腾腾的湘菜，有好几碗菜和白米饭",
              caption: "不过饭菜挺好吃",
            },
          ],
        },
        {
          id: "yunnan",
          name: "云南菜小馆",
          dateLabel: "2026.08.23",
          x: 0.32, y: 0.52,
          photos: [
            {
              src: "assets/photos/changsha/yunnan-01.webp",
              alt: "餐桌上的几道云南菜和两杯饮品",
              caption: "云南菜吃吃吃",
            },
          ],
        },
        {
          id: "juzizhou",
          name: "橘子洲",
          dateLabel: "2026.08.23",
          x: 0.2549, y: 0.6151,
          photos: [
            {
              src: "assets/photos/changsha/juzizhou-01.webp",
              alt: "橘子洲头的青年毛泽东雕像，背景是晚霞",
              caption: "橘子洲和夕阳，走的小敏当时好累的勒",
            },
            {
              src: "assets/photos/changsha/juzizhou-02.webp",
              alt: "橘子洲傍晚的晚霞与远处山影",
              caption: "橘子洲和夕阳，走的小敏当时好累的勒",
            },
          ],
        },
        {
          id: "world-window",
          name: "长沙世界之窗",
          dateLabel: "2026.08.24",
          x: 0.7759, y: 0.3751,
          photos: [
            {
              src: "assets/photos/changsha/world-window-01.webp",
              alt: "小敏坐在游乐场的旋转木马上，回头看向镜头",
              caption: "在游乐场里玩，，，哇呜我只有这张照片，可惜摩天轮等了这么久居然没拍张照，当时光想着怎么亲小敏了，结果没敢动",
            },
            {
              src: "assets/photos/changsha/world-window-02.webp",
              alt: "餐桌上摆着小龙虾、烤串和其他小吃",
              caption: "小龙虾美味捏，下次还给小敏剥小龙虾",
            },
          ],
        },
      ],
    },
    {
      id: "chongqing",
      name: "重庆",
      dateLabel: "2026.08.25 – 08.28",
      overview: { x: 0.5261, y: 0.5393, side: "left" },
      map: "assets/maps/chongqing.jpg",
      spots: [
        {
          id: "train",
          name: "去重庆的高铁上",
          dateLabel: "2026.08.25",
          x: 0.76, y: 0.205,
          photos: [
            {
              src: "assets/photos/chongqing/train-01.webp",
              alt: "高铁车窗外，蓝天白云下的青山和铁路护栏",
              caption: "去重庆的高铁上，很动漫的云",
            },
          ],
        },
        {
          id: "riverside",
          name: "江边",
          dateLabel: "2026.08.25",
          x: 0.755, y: 0.675,
          photos: [
            {
              src: "assets/photos/chongqing/riverside-01.webp",
              alt: "夜晚的江边露台，穿浅色裙子的女生背对镜头看着对岸灯火",
              caption: "江边吃吃吃",
            },
          ],
        },
        {
          id: "huguang",
          name: "湖广会馆",
          dateLabel: "2026.08.26",
          x: 0.895, y: 0.598,
          photos: [
            {
              src: "assets/photos/chongqing/huguang-01.webp",
              alt: "湖广会馆的古戏台下坐满观众，台上正在演戏",
              caption: "看戏ing",
            },
          ],
        },
        {
          id: "chaotianmen",
          name: "朝天门",
          dateLabel: "2026.08.26",
          x: 0.895, y: 0.515,
          photos: [
            {
              src: "assets/photos/chongqing/chaotianmen-01.webp",
              alt: "白天从朝天门望向长江与对岸的高楼，阳光很足",
              caption: "下午和晚上的朝天门，，这天热死了喂www",
            },
            {
              src: "assets/photos/chongqing/chaotianmen-02.webp",
              alt: "夜晚的朝天门来福士与周围亮灯的高楼",
              caption: "下午和晚上的朝天门，，这天热死了喂www",
            },
          ],
        },
        {
          id: "hongyadong",
          name: "洪崖洞",
          dateLabel: "2026.08.26",
          x: 0.748, y: 0.5,
          photos: [
            {
              src: "assets/photos/chongqing/hongyadong-01.webp",
              alt: "夜晚灯火辉煌的洪崖洞层层叠叠，前景是江面与游船",
              caption: "坐船看洪崖洞，最有氛围的一集，可惜人太多了",
            },
          ],
        },
        {
          id: "ume",
          name: "重庆UME影城（南滨）",
          dateLabel: "2026.08.27",
          x: 0.89, y: 0.67,
          photos: [
            {
              src: "assets/photos/chongqing/ume-01.webp",
              alt: "电影院银幕上正在放映电影片名画面",
              caption: "哇哦，劲爆电影",
            },
            {
              src: "assets/photos/chongqing/ume-02.webp",
              alt: "电影院银幕上正在放映一段两人靠在一起的电影画面",
              caption: "哇哦，劲爆电影",
            },
          ],
        },
        {
          id: "oceanarium",
          name: "海洋馆",
          dateLabel: "2026.08.28",
          x: 0.13, y: 0.375,
          photos: [
            {
              src: "assets/photos/chongqing/oceanarium-01.webp",
              alt: "小敏站在蓝色的大鱼缸前，举着手机拍里面的鱼群",
              caption: "小鱼和小敏",
            },
            {
              src: "assets/photos/chongqing/oceanarium-02.webp",
              alt: "小敏在企鹅馆里看水池边的几只企鹅",
              caption: "咕咕嘎嘎......",
            },
            {
              src: "assets/photos/chongqing/oceanarium-03.webp",
              alt: "巨大的水族箱里，一位美人鱼表演者在鱼群上方游动",
              caption: "很神圣的一个美人鱼",
            },
            {
              src: "assets/photos/chongqing/oceanarium-04.webp",
              alt: "玻璃展柜里趴着的一只土拨鼠",
              caption: "无能的土拨鼠呜呜呜，好可怜",
            },
          ],
        },
        {
          id: "hotpot",
          name: "解放碑旁的火锅店",
          dateLabel: "2026.08.28",
          x: 0.742, y: 0.593,
          photos: [
            {
              src: "assets/photos/chongqing/hotpot-01.webp",
              alt: "桌上摆着红汤鸳鸯火锅、配菜和两杯饮料",
              caption: "最好吃的一顿火锅，这个双椒牛肉够小敏馋一辈子",
            },
            {
              src: "assets/photos/chongqing/hotpot-02.webp",
              alt: "筷子夹起一片沾满红油的牛肉",
              caption: "最好吃的一顿火锅，这个双椒牛肉够小敏馋一辈子",
            },
          ],
        },
        {
          id: "cat-cafe",
          name: "观音桥的猫咖",
          dateLabel: "2026.08.28",
          x: 0.66, y: 0.53,
          photos: [
            {
              src: "assets/photos/chongqing/cat-cafe-01.webp",
              alt: "小敏低头看着怀里的灰色小猫，腿上盖着黄色小毯子",
              caption: "最后一刻......猫咖撸一撸小咪",
            },
          ],
        },
      ],
    },
  ],
};
