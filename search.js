// 模糊搜索：俗称、同义词、拼音、常见症状 → 器官 / 习惯。首页和阅读页目录共用。
// 想让某个词能搜到某篇文章，就把词加到对应 id 后面（空格分隔）。
window.ALIASES = {
  "hair": "toufa 洗头 洗发 烫发 染发 护发 头毛 脱发 掉发 秃头 白发 发质 发际线",
  "scalp": "toupi 洗头 洗发水 头屑 头皮屑 头痒 脂溢 油头",
  "face-skin": "lianbu pifu 脸 面部 皮肤 痘痘 青春痘 粉刺 痤疮 皱纹 护肤 毛孔 斑 色斑 黑眼圈 skin",
  "eyes": "yanjing 眼 眼珠 视力 近视 远视 老花 干眼 眼睛干 散光 白内障 青光眼 eye",
  "ears": "erduo 耳 听力 耳鸣 耳聋 耳屎 中耳炎 ear",
  "nose": "bizi 打鼾 张嘴睡觉 口呼吸 鼻 鼻子 呼吸 鼻炎 鼻塞 过敏 打鼾 打呼噜 口呼吸",
  "lips": "zuichun 嘴 唇 嘴巴 嘴唇干 口唇 唇裂",
  "teeth": "yachi 牙 牙齿 蛀牙 龋齿 牙疼 牙痛 刷牙 智齿 tooth",
  "gums": "yaying 牙床 牙周 牙周炎 牙龈出血 牙龈萎缩 口臭",
  "tongue": "shetou 舌 舌苔 味觉 口腔溃疡",
  "brain": "danao 脑 脑子 头 头脑 记忆 记忆力 失眠 头痛 头疼 偏头痛 中风 脑卒中 老年痴呆 认知 焦虑 抑郁 情绪 神经",
  "neck": "jingbu bozi 脖子 脖 颈 颈椎 落枕 富贵包 颈椎病 低头",
  "throat-voice": "yanhou shengdai 喉咙 嗓子 咽 喉 声带 声音 嗓音 沙哑 咽炎 扁桃体",
  "thyroid": "jiazhuangxian 甲亢 甲减 甲状腺结节 大脖子 碘 激素",
  "shoulders": "jianbu 肩 肩膀 肩周炎 五十肩 圆肩 肩颈",
  "arms": "shoubi 胳膊 手臂 臂 二头肌 三头肌 拜拜肉 上臂",
  "hands-wrists": "shou shouwan 手 手掌 手腕 手指 鼠标手 腱鞘炎 腕管 hand wrist",
  "nails": "zhijia 指甲 趾甲 灰指甲 甲沟炎 倒刺 nail",
  "chest": "xiongbu 胸 胸肌 胸部 乳房 胸口",
  "core": "fubu 肚子 腹部 腹肌 小肚子 肚腩 啤酒肚 核心 马甲线 腰围 腹 abs",
  "upper-back": "beibu 背 后背 背部 背肌 驼背 含胸",
  "spine": "jizhu yao 腰 腰疼 腰痛 腰椎 腰间盘 腰椎间盘突出 脊椎 脊柱 下背 坐骨神经 back",
  "lungs": "fei 肺 肺部 呼吸 咳嗽 哮喘 肺活量 肺炎 气短 lung",
  "heart": "xinzang 心 心脏 心跳 心率 心慌 心悸 胸闷 冠心病 心梗 心肌梗死",
  "blood-vessels": "xueguan xueya 血管 血压 高血压 低血压 动脉 静脉 血脂 胆固醇 动脉硬化 静脉曲张 循环",
  "liver": "ganzang 肝 肝脏 脂肪肝 转氨酶 肝炎 肝硬化 解酒",
  "gallbladder": "dannang 胆 胆结石 胆囊炎 胆汁",
  "stomach": "wei 胃 胃疼 胃痛 胃炎 反酸 烧心 胃溃疡 消化不良 肚子疼 胃胀 幽门螺杆菌",
  "spleen": "pizang 脾 脾脏 免疫",
  "pancreas": "yixian 胰 胰腺 胰岛素 血糖 糖尿病 胰腺炎",
  "kidneys": "shenzang 肾 肾脏 腰子 尿蛋白 肾结石 肾虚 kidney",
  "small-intestine": "xiaochang 肠 肠道 小肠 吸收 腹泻 拉肚子",
  "large-intestine": "dachang 肠 肠道 大肠 结肠 便秘 拉肚子 腹泻 痔疮 肛门 肠道菌群 益生菌 屁股疼",
  "bladder": "pangguang 尿 尿频 尿急 憋尿 漏尿 尿路感染 小便",
  "male-reproductive": "nanxing shengzhi 男性 生殖器 阴茎 睾丸 前列腺 精子 性功能 勃起 早泄 阳痿 性能力 备孕 男科",
  "female-reproductive": "nvxing shengzhi 女性 生殖器 子宫 卵巢 阴道 月经 例假 痛经 经期 备孕 怀孕 乳腺 妇科 更年期",
  "pelvic-floor": "pendi 盆底 凯格尔 漏尿 产后 提肛",
  "glutes": "tunbu 屁股 臀 臀部 翘臀 臀肌 butt",
  "hips": "kuan kuanguanjie 髋 胯 骨盆 髋部",
  "thighs": "datui 大腿 腿 股四头肌 腘绳肌 腿部肌肉 腿粗 leg",
  "knees": "xi xiguanjie 膝 膝盖 膝关节 半月板 跑步膝 髌骨 knee",
  "calves": "xiaotui 小腿 腿 腓肠肌 抽筋 小腿肚 胫骨 静脉曲张 leg",
  "ankles": "jiaohuai 脚踝 踝 崴脚 扭脚 踝关节 ankle",
  "feet": "zubu jiao 脚 足 脚底 足底 扁平足 足弓 脚气 足底筋膜炎 foot",
  "bones": "guge 骨 骨头 骨骼 骨质疏松 补钙 钙 骨密度 骨折",
  "smoking": "xiyan 烟 抽烟 香烟 尼古丁 戒烟 二手烟 tobacco cigarette",
  "vaping": "dianziyan 电子烟 雾化 vape",
  "alcohol": "yinjiu hejiu 酒 喝酒 饮酒 啤酒 白酒 红酒 醉酒 戒酒 酗酒",
  "sedentary": "jiuzuo 久坐 坐太久 不运动 缺乏运动 办公室 上班族",
  "sleep-loss": "aoye shuimian 熬夜 失眠 睡眠 睡不着 睡不够 晚睡 通宵 sleep",
  "sugar": "gaotang 糖 甜食 奶茶 可乐 饮料 甜 控糖 戒糖",
  "salt": "gaoyan 盐 咸 重口味 钠 酱油 腌制",
  "sun": "rishai shaishang 晒 太阳 日晒 晒伤 晒黑 紫外线 防晒",
  "screens": "pingmu shouji 屏幕 手机 电脑 刷手机 看手机 低头族 蓝光",
  "noise": "zaoyin erji 噪音 耳机 大声 音量 吵",
  "greasy": "zhongyou youni 油 油腻 重油 油炸 炸鸡 薯条 烧烤 肥肉 反式脂肪 油烟 外卖 地沟油 fried",
  "hair-dye": "tangran tangfa ranfa piaofa 烫发 染发 漂发 烫头 染头 漂色 拉直 离子烫 头发毛躁 发质 洗头",
  "early-sleep": "zaoshui zaoqi 早睡 早起 作息 规律 睡眠 睡觉 生物钟 sleep",
  "breakfast": "zaocan jidan lanmei 早餐 早饭 鸡蛋 蛋 蓝莓 莓 牛奶 燕麦 蛋白质",
  "nuts": "jianguo 坚果 核桃 杏仁 腰果 开心果 花生 零食",
  "exercise": "yundong 运动 锻炼 健身 跑步 快走 走路 步数 力量训练 撸铁 游泳 骑车 workout",
  "vegetables": "shucai shuiguo 蔬菜 水果 青菜 全谷物 粗粮 杂粮 膳食纤维 纤维 饮食 健康饮食",
  "toilet-sitting": "cesuo dabian 厕所 上厕所 大便 拉屎 马桶 蹲坑 痔疮 便秘 便血 肛门 玩手机 久坐",
  "handwashing": "xishou 洗手 七步洗手法 手卫生 肥皂 洗手液 免洗 病菌 细菌 传染",
  "nasal-sleep": "bihuxi koahuxi 鼻呼吸 口呼吸 张嘴睡觉 打鼾 打呼噜 嘴贴 封嘴 睡眠呼吸暂停 口干",
  "brushing": "shuaya yaxian 刷牙 牙刷 牙膏 牙线 牙间刷 冲牙器 含氟 巴氏刷牙法 口臭 蛀牙 洗牙",
  "forward-head": "titai ditou 体态 低头 低头族 头前伸 乌龟颈 颈前伸 富贵包 玩手机 颈椎",
  "rounded-shoulders": "titai yuanjian tuobei 体态 圆肩 驼背 含胸 弓背 高低肩 肩膀内扣",
  "pelvic-tilt": "titai pengu 体态 骨盆前倾 骨盆 塌腰 翘臀 小肚子 腰酸",
  "crossed-legs": "titai erlangtui 体态 跷二郎腿 翘二郎腿 跷腿 坐姿 腿麻",
  "shoulder-bag": "titai beibao 体态 单肩包 背包 书包 高低肩 斜挎包 包太重",
  "stress": "yali 压力 焦虑 紧张 情绪 抑郁 内耗 累 精神压力",
  "sleep-naked": "luoshui 裸睡 睡觉不穿衣服 不穿内裤 睡衣 睡眠 体温 精子 透气",
  "leaving-home": "chengzhang yuanshengjiating 成长 朝圣之路 男生 男人 原生家庭 父母 独立 脱离父母 妈宝 边界 自我分化 心理",
  "self-improvement": "chengzhang tisheng 成长 朝圣之路 男生 男人 提升自己 自律 自我提升 健身 学习 存钱 习惯养成",
  "no-simping": "chengzhang tiangou 成长 朝圣之路 男生 男人 舔狗 讨好 恋爱 暧昧 依恋 自尊 自卑 追女生 失恋"
};
// 返回是否命中：先找整词（名称、英文、俗称、拼音），再退而求其次做逐字容错匹配。
window.fuzzyMatch = function (o, q) {
  if (!q) return true;
  q = q.toLowerCase().replace(/\s+/g, '');
  var hay = (o.name + ' ' + (o.en || '') + ' ' + o.id + ' ' + (o.region || '') + ' ' + (ALIASES[o.id] || '')).toLowerCase();
  var flat = hay.replace(/[\s\-&]+/g, '');
  if (flat.indexOf(q) >= 0) return true;
  // 逐字：查询里每个字都在里面出现（顺序不限），允许错一个字（查询 ≥3 个字时）
  if (!/[\u4e00-\u9fff]/.test(q)) return false;
  var chars = Array.from(q).filter(function (ch) { return /[\u4e00-\u9fff]/.test(ch); }), miss = 0;
  chars.forEach(function (ch) { if (flat.indexOf(ch) < 0) miss++; });
  return miss === 0 && chars.length > 1 ? true : (chars.length >= 3 && miss <= 1);
};
