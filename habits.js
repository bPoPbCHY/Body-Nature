// Body-Nature 有害习惯清单：首页“伤害身体的习惯”一栏与配图共用。
// organs 为受影响的器官 id（见 organs.js），首页悬停时会在人体上高亮它们。
window.HABITS = [
  { id: "smoking", name: "吸烟", en: "Smoking", path: "habits/smoking.md", icon: "smoking", organs: ["lungs", "heart", "blood-vessels", "brain", "teeth", "gums", "throat-voice", "face-skin", "eyes", "stomach", "pancreas", "kidneys", "bladder", "bones", "male-reproductive", "female-reproductive"] },
  { id: "vaping", name: "电子烟", en: "E-cigarettes", path: "habits/vaping.md", icon: "smoking-cessation", organs: ["lungs", "heart", "blood-vessels", "brain", "gums", "throat-voice"] },
  { id: "alcohol", name: "饮酒", en: "Alcohol", path: "habits/alcohol.md", icon: "alcohol", organs: ["liver", "brain", "heart", "blood-vessels", "stomach", "pancreas", "throat-voice", "tongue", "large-intestine", "female-reproductive", "male-reproductive", "bones"] },
  { id: "sedentary", name: "久坐不动", en: "Sitting too much", path: "habits/sedentary.md", icon: "laptop", organs: ["heart", "blood-vessels", "spine", "glutes", "thighs", "calves", "pancreas", "liver", "bones", "core"] },
  { id: "sleep-loss", name: "熬夜与睡眠不足", en: "Sleep loss", path: "habits/sleep-loss.md", icon: "face-sleepy", organs: ["brain", "heart", "blood-vessels", "pancreas", "face-skin", "eyes", "spleen"] },
  { id: "sugar", name: "高糖饮食", en: "Too much sugar", path: "habits/sugar.md", icon: "sugar", organs: ["teeth", "gums", "liver", "pancreas", "heart", "blood-vessels", "core"] },
  { id: "salt", name: "高盐饮食", en: "Too much salt", path: "habits/salt.md", icon: "blood-pressure_monitor", organs: ["blood-vessels", "heart", "brain", "kidneys", "stomach", "bones"] },
  { id: "sun", name: "过度日晒", en: "Too much sun", path: "habits/sun.md", icon: "skin-layers", organs: ["face-skin", "scalp", "lips", "eyes", "hair"] },
  { id: "screens", name: "长时间看屏幕", en: "Too much screen time", path: "habits/screens.md", icon: "phone", organs: ["eyes", "neck", "shoulders", "hands-wrists", "brain", "spine"] },
  { id: "noise", name: "噪音与大音量耳机", en: "Loud noise", path: "habits/noise.md", icon: "megaphone", organs: ["ears", "brain", "heart", "blood-vessels"] },
  { id: "stress", name: "长期压力", en: "Chronic stress", path: "habits/stress.md", icon: "mental-health", organs: ["brain", "heart", "blood-vessels", "stomach", "large-intestine", "face-skin", "hair", "neck", "shoulders"] },
  { id: "greasy", name: "重油饮食", en: "Greasy & fried food", path: "habits/greasy.md", icon: "unhealthy-food", organs: ["heart","blood-vessels","liver","gallbladder","pancreas","stomach","core","lungs"] },
  { id: "hair-dye", name: "频繁烫染", en: "Frequent perms & dyes", path: "habits/hair-dye.md", icon: "hair", organs: ["hair","scalp"] },
  { id: "early-sleep", kind: "good", name: "早睡早起、规律作息", en: "Regular sleep schedule", path: "habits/early-sleep.md", icon: "happy-sleepy", organs: ["brain","heart","blood-vessels","pancreas","face-skin","eyes","spleen"] },
  { id: "breakfast", kind: "good", name: "早餐吃鸡蛋和蓝莓", en: "Eggs & blueberries for breakfast", path: "habits/breakfast.md", icon: "hot-meal", organs: ["brain","eyes","pancreas","blood-vessels","thighs"] },
  { id: "nuts", kind: "good", name: "每天一小把坚果", en: "A handful of nuts a day", path: "habits/nuts.md", icon: "nutrition", organs: ["heart","blood-vessels","pancreas","brain","large-intestine"] },
  { id: "exercise", kind: "good", name: "规律运动", en: "Regular exercise", path: "habits/exercise.md", icon: "running", organs: ["heart","blood-vessels","lungs","pancreas","brain","bones","thighs","glutes","core","knees","large-intestine"] },
  { id: "vegetables", kind: "good", name: "多吃蔬果和全谷物", en: "Vegetables, fruit & whole grains", path: "habits/vegetables.md", icon: "vegetables", organs: ["large-intestine","small-intestine","heart","blood-vessels","pancreas","eyes","liver"] }
];
