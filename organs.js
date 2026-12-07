// Body-Nature 器官清单：首页、器官卡片图生成脚本共用的唯一数据源。
// 新增器官：在这里加一项，然后写对应的 md，再运行 tools/make_cards.js 生成配图。
//
// 字段说明
//   id     英文短名，也是位置图 assets/organs/<id>.jpg 与主图 assets/photos/<id>.jpg 的文件名
//   name   中文名            en   英文名
//   path   md 路径
//   layer  external 外部 / internal 内部
//   half   upper 上半身 / lower 下半身
//   region 首页列表分组
//   sys    所属系统（决定颜色）
//   view   在 front 正面 / back 背面 图上定位
//   spots  热点 [x, y, 半径]，单位为人体图原图像素（1365×2048）
//   muscles 对应的肌肉蒙版分组（可点击的肌肉区域）
//   icon   assets/icons/ 下的图标名（Health Icons，CC0）

window.SYSTEMS = {
  skin:        { name: "皮肤与毛发", color: "#d08b4f" },
  sense:       { name: "感官",       color: "#3d7fc1" },
  oral:        { name: "口腔",       color: "#d9667b" },
  muscle:      { name: "肌肉",       color: "#c8463d" },
  joint:       { name: "关节与骨骼", color: "#7d62b3" },
  nervous:     { name: "神经",       color: "#6a4fa3" },
  respiratory: { name: "呼吸",       color: "#2e9bb5" },
  circulatory: { name: "循环",       color: "#d23c3c" },
  digestive:   { name: "消化",       color: "#d98b26" },
  endocrine:   { name: "内分泌",     color: "#b0569b" },
  immune:      { name: "免疫",       color: "#5f8f2f" },
  urinary:     { name: "泌尿与盆底", color: "#2f8f7f" },
  reproductive:{ name: "生殖",       color: "#c0507e" }
};

window.REGIONS_ORDER = ["头面部", "口腔", "颈部", "肩与上肢", "躯干", "胸腔内脏", "腹腔内脏", "盆腔", "下肢", "全身"];

window.ORGANS = [
  // ---------- 头面部 ----------
  { id: "hair", name: "头发", en: "Hair", path: "organs/external/upper/hair.md", layer: "external", half: "upper", region: "头面部", sys: "skin", view: "front", spots: [[683, 78, 46]], icon: "hair" },
  { id: "scalp", name: "头皮", en: "Scalp", path: "organs/external/upper/scalp.md", layer: "external", half: "upper", region: "头面部", sys: "skin", view: "back", spots: [[683, 120, 60]], icon: "head" },
  { id: "face-skin", name: "面部皮肤", en: "Facial skin", path: "organs/external/upper/face-skin.md", layer: "external", half: "upper", region: "头面部", sys: "skin", view: "front", spots: [[683, 140, 26], [632, 225, 20], [734, 225, 20]], icon: "skin-layers" },
  { id: "eyes", name: "眼睛", en: "Eyes", path: "organs/external/upper/eyes.md", layer: "external", half: "upper", region: "头面部", sys: "sense", view: "front", spots: [[648, 182, 17], [718, 182, 17]], icon: "eye" },
  { id: "ears", name: "耳朵", en: "Ears", path: "organs/external/upper/ears.md", layer: "external", half: "upper", region: "头面部", sys: "sense", view: "front", spots: [[592, 200, 18], [774, 200, 18]], icon: "ear" },
  { id: "nose", name: "鼻子与鼻呼吸", en: "Nose & nasal breathing", path: "organs/internal/respiratory/nose-breathing.md", layer: "external", half: "upper", region: "头面部", sys: "respiratory", view: "front", spots: [[683, 218, 16]], icon: "nose" },
  { id: "lips", name: "嘴唇", en: "Lips", path: "organs/external/upper/lips.md", layer: "external", half: "upper", region: "头面部", sys: "skin", view: "front", spots: [[683, 262, 18]], icon: "mouth" },
  // ---------- 口腔（内部） ----------
  { id: "teeth", name: "牙齿", en: "Teeth", path: "organs/internal/oral/teeth.md", layer: "internal", half: "upper", region: "口腔", sys: "oral", view: "front", spots: [[660, 258, 13]], icon: "tooth" },
  { id: "gums", name: "牙龈", en: "Gums", path: "organs/internal/oral/gums.md", layer: "internal", half: "upper", region: "口腔", sys: "oral", view: "front", spots: [[706, 258, 13]], icon: "mouth" },
  { id: "tongue", name: "舌头", en: "Tongue", path: "organs/internal/oral/tongue.md", layer: "internal", half: "upper", region: "口腔", sys: "oral", view: "front", spots: [[683, 280, 12]], icon: "face-tongue" },
  { id: "brain", name: "大脑", en: "Brain", path: "organs/internal/nervous/brain.md", layer: "internal", half: "upper", region: "头面部", sys: "nervous", view: "front", spots: [[683, 125, 50]], icon: "neurology" },
  // ---------- 颈部 ----------
  { id: "neck", name: "颈部", en: "Neck", path: "organs/external/upper/neck.md", layer: "external", half: "upper", region: "颈部", sys: "joint", view: "back", spots: [[683, 330, 40]], icon: "spine" },
  { id: "throat-voice", name: "咽喉与声带", en: "Throat & voice", path: "organs/internal/respiratory/throat-voice.md", layer: "internal", half: "upper", region: "颈部", sys: "respiratory", view: "front", spots: [[683, 340, 18]], icon: "ear-nose-throat" },
  { id: "thyroid", name: "甲状腺", en: "Thyroid", path: "organs/internal/endocrine/thyroid.md", layer: "internal", half: "upper", region: "颈部", sys: "endocrine", view: "front", spots: [[683, 382, 18]], icon: "thyroid" },
  // ---------- 肩与上肢 ----------
  { id: "shoulders", name: "肩部", en: "Shoulders", path: "organs/external/upper/shoulders.md", layer: "external", half: "upper", region: "肩与上肢", sys: "muscle", view: "front", spots: [], muscles: ["shoulders"], icon: "joints" },
  { id: "arms", name: "手臂肌肉", en: "Arm muscles", path: "organs/external/upper/arms.md", layer: "external", half: "upper", region: "肩与上肢", sys: "muscle", view: "front", spots: [], muscles: ["biceps", "triceps", "forearms"], icon: "arm" },
  { id: "hands-wrists", name: "手与手腕", en: "Hands & wrists", path: "organs/external/upper/hands-wrists.md", layer: "external", half: "upper", region: "肩与上肢", sys: "joint", view: "front", spots: [[290, 1040, 55], [1078, 1040, 55]], icon: "clean-hands" },
  { id: "nails", name: "指甲与趾甲", en: "Nails", path: "organs/external/upper/nails.md", layer: "external", half: "upper", region: "肩与上肢", sys: "skin", view: "front", spots: [[232, 1170, 22], [1134, 1170, 22]], icon: "fingernail" },
  // ---------- 躯干（外部） ----------
  { id: "chest", name: "胸部肌肉", en: "Chest muscles", path: "organs/external/upper/chest.md", layer: "external", half: "upper", region: "躯干", sys: "muscle", view: "front", spots: [], muscles: ["chest"], icon: "gym" },
  { id: "core", name: "腹部核心", en: "Core & abdominals", path: "organs/external/upper/core.md", layer: "external", half: "upper", region: "躯干", sys: "muscle", view: "front", spots: [], muscles: ["abs", "obliques"], icon: "weights" },
  { id: "upper-back", name: "背部肌肉", en: "Back muscles", path: "organs/external/upper/upper-back.md", layer: "external", half: "upper", region: "躯干", sys: "muscle", view: "back", spots: [], muscles: ["upper_back", "lats"], icon: "back-pain" },
  { id: "spine", name: "脊柱与下背", en: "Spine & lower back", path: "organs/internal/skeletal/spine.md", layer: "external", half: "upper", region: "躯干", sys: "joint", view: "back", spots: [[683, 560, 22], [683, 640, 22]], muscles: ["lower_back"], icon: "spine" },
  // ---------- 胸腔内脏 ----------
  { id: "lungs", name: "肺", en: "Lungs", path: "organs/internal/respiratory/lungs.md", layer: "internal", half: "upper", region: "胸腔内脏", sys: "respiratory", view: "front", spots: [[598, 560, 70], [770, 560, 70]], icon: "lungs" },
  { id: "heart", name: "心脏", en: "Heart", path: "organs/internal/circulatory/heart.md", layer: "internal", half: "upper", region: "胸腔内脏", sys: "circulatory", view: "front", spots: [[712, 610, 45]], icon: "heart-organ" },
  { id: "blood-vessels", name: "血管与血压", en: "Blood vessels", path: "organs/internal/circulatory/blood-vessels.md", layer: "internal", half: "upper", region: "全身", sys: "circulatory", view: "front", spots: [[372, 760, 30]], icon: "blood-vessel" },
  // ---------- 腹腔内脏 ----------
  { id: "liver", name: "肝脏", en: "Liver", path: "organs/internal/digestive/liver.md", layer: "internal", half: "upper", region: "腹腔内脏", sys: "digestive", view: "front", spots: [[610, 715, 52]], icon: "liver" },
  { id: "gallbladder", name: "胆囊", en: "Gallbladder", path: "organs/internal/digestive/gallbladder.md", layer: "internal", half: "upper", region: "腹腔内脏", sys: "digestive", view: "front", spots: [[650, 772, 20]], icon: "gallbladder" },
  { id: "stomach", name: "胃", en: "Stomach", path: "organs/internal/digestive/stomach.md", layer: "internal", half: "upper", region: "腹腔内脏", sys: "digestive", view: "front", spots: [[755, 715, 42]], icon: "stomach" },
  { id: "spleen", name: "脾脏", en: "Spleen", path: "organs/internal/immune/spleen.md", layer: "internal", half: "upper", region: "腹腔内脏", sys: "immune", view: "front", spots: [[842, 690, 26]], icon: "spleen" },
  { id: "pancreas", name: "胰腺", en: "Pancreas", path: "organs/internal/digestive/pancreas.md", layer: "internal", half: "upper", region: "腹腔内脏", sys: "endocrine", view: "front", spots: [[722, 790, 24]], icon: "pancreas" },
  { id: "kidneys", name: "肾脏", en: "Kidneys", path: "organs/internal/urinary/kidneys.md", layer: "internal", half: "upper", region: "腹腔内脏", sys: "urinary", view: "back", spots: [[615, 780, 34], [751, 780, 34]], icon: "kidneys" },
  { id: "small-intestine", name: "小肠", en: "Small intestine", path: "organs/internal/digestive/small-intestine.md", layer: "internal", half: "lower", region: "腹腔内脏", sys: "digestive", view: "front", spots: [[683, 870, 50]], icon: "intestine" },
  { id: "large-intestine", name: "大肠", en: "Large intestine", path: "organs/internal/digestive/large-intestine.md", layer: "internal", half: "lower", region: "腹腔内脏", sys: "digestive", view: "front", spots: [[588, 880, 26], [778, 880, 26]], icon: "colon" },
  // ---------- 盆腔 ----------
  { id: "bladder", name: "膀胱", en: "Bladder", path: "organs/internal/urinary/bladder.md", layer: "internal", half: "lower", region: "盆腔", sys: "urinary", view: "front", spots: [[683, 950, 24]], icon: "bladder" },
  { id: "male-reproductive", name: "男性生殖系统", en: "Male reproductive system", path: "organs/internal/reproductive/male.md", layer: "internal", half: "lower", region: "盆腔", sys: "reproductive", view: "front", spots: [[720, 1000, 18]], icon: "testicles" },
  { id: "female-reproductive", name: "女性生殖系统", en: "Female reproductive system", path: "organs/internal/reproductive/female.md", layer: "internal", half: "lower", region: "盆腔", sys: "reproductive", view: "front", spots: [[646, 1000, 18]], icon: "female-reproductive_system" },
  { id: "pelvic-floor", name: "盆底肌", en: "Pelvic floor", path: "organs/internal/urinary/pelvic-floor.md", layer: "internal", half: "lower", region: "盆腔", sys: "urinary", view: "front", spots: [[683, 1040, 18]], icon: "body" },
  // ---------- 下肢 ----------
  { id: "glutes", name: "臀部肌肉", en: "Glutes", path: "organs/external/lower/glutes.md", layer: "external", half: "lower", region: "下肢", sys: "muscle", view: "back", spots: [], muscles: ["glutes"], icon: "running" },
  { id: "hips", name: "髋关节", en: "Hips", path: "organs/external/lower/hips.md", layer: "external", half: "lower", region: "下肢", sys: "joint", view: "front", spots: [[520, 960, 34], [846, 960, 34]], icon: "joints" },
  { id: "thighs", name: "大腿肌肉", en: "Thigh muscles", path: "organs/external/lower/thighs.md", layer: "external", half: "lower", region: "下肢", sys: "muscle", view: "front", spots: [], muscles: ["quads", "hamstrings"], icon: "leg" },
  { id: "knees", name: "膝关节", en: "Knees", path: "organs/external/lower/knees.md", layer: "external", half: "lower", region: "下肢", sys: "joint", view: "front", spots: [[530, 1395, 38], [836, 1395, 38]], icon: "joints" },
  { id: "calves", name: "小腿", en: "Calves & shins", path: "organs/external/lower/calves.md", layer: "external", half: "lower", region: "下肢", sys: "muscle", view: "back", spots: [], muscles: ["calves"], icon: "leg" },
  { id: "ankles", name: "脚踝", en: "Ankles", path: "organs/external/lower/ankles.md", layer: "external", half: "lower", region: "下肢", sys: "joint", view: "front", spots: [[522, 1855, 28], [846, 1855, 28]], icon: "foot" },
  { id: "feet", name: "足部", en: "Feet", path: "organs/external/lower/feet.md", layer: "external", half: "lower", region: "下肢", sys: "joint", view: "front", spots: [[478, 1940, 40], [888, 1940, 40]], icon: "foot" },
  // ---------- 全身 ----------
  { id: "bones", name: "骨骼与骨密度", en: "Bones", path: "organs/internal/skeletal/bones.md", layer: "internal", half: "lower", region: "全身", sys: "joint", view: "front", spots: [[560, 1180, 26], [806, 1180, 26]], icon: "bone" }
];
