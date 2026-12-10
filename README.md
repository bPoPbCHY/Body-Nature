# Body-Nature · 人体器官知识库

长期维护的个人身体管理知识库：**从头发、头皮到足部，每个器官或部位一个 Markdown 文件**，包含位置配图、如何保护、如何提升、何时就医和参考资料。用 git 记录每一次迭代。

目前收录 45 个部位，按 **外部 / 内部** 和 **上半身 / 下半身** 分类；另有四栏：**伤害身体的习惯**（15 篇：吸烟、电子烟、饮酒、久坐、熬夜、高糖、高盐、重油、日晒、看屏幕、噪音、长期压力、频繁烫染、如厕久坐玩手机、咖啡和能量饮料），每篇写清伤害哪些器官、证据、怎么戒除或减少；**好习惯与好食物**（13 篇：早睡早起、早餐吃鸡蛋和蓝莓、每天一小把坚果、规律运动、多吃蔬果和全谷物、勤洗手、睡觉用鼻子呼吸、正确刷牙和用牙线、裸睡、处理家里的霉菌、清除被子里的螨虫、每天喝够水、定期体检），每篇写清对哪些器官有益、证据强度、怎么做；**体态**（5 篇：头前伸、圆肩驼背、骨盆前倾、跷二郎腿、单肩背包），每篇写成因、自测和矫正练习；**成长与心理 · 男生的朝圣之路**（本站重点专题，首页顶部横幅；总览 + 六站：离家、立身、炼心、择偶、相守、担当），每篇有图解（`assets/growth/`，用 `node tools/make_growth_figs.js` 生成）、TED 演讲视频（联网时可播放）、自测和具体做法。

## 打开首页
- 本地：在仓库根目录运行 `python3 -m http.server`，浏览器打开 http://localhost:8000
- 在线：GitHub 仓库 Settings → Pages → Deploy from a branch → `main` / `(root)`

首页默认是 **可 360° 旋转的 3D 人体**（需要通过 http 服务打开）：
- 拖动旋转、滚轮缩放、右键平移；鼠标悬停显示部位名称和照片，点击打开文章
- **男 / 女** 两个模型切换
- 图层开关：皮肤、肌肉、骨骼、内脏、血管、神经，可自由组合（打开内部图层时皮肤自动变半透明）

也可以切换到 **2D** 解剖图：
- **正面 / 背面** 切换
- **全部 / 外部 / 内部器官** 图层切换（内部模式下人体变淡，显示内脏位置）
- 肌肉区域可直接点击，其他部位用彩色圆点标出；右侧列表可搜索，悬停会在人体上高亮

## 问 AI（本地模型 + 本地检索）
首页和文章页顶栏的 **问 AI** 按钮会打开对话框，用你电脑上的大模型、根据本知识库的内容回答：
1. 打开 Ollama（应用或终端 `ollama serve`），确认模型已下载：`ollama list`
2. 在仓库根目录运行 `python3 -m http.server`，浏览器打开 http://localhost:8000 （不要直接双击 html 文件）
3. 点 **问 AI**，右上角齿轮里填模型名（默认 `qwen3.8-27b-uncensored`），点“测试连接”

工作方式：
- 检索在浏览器里完成（`assets/chat.js`，BM25 关键词检索，中文按字和词组切分，支持同义词），不需要额外的向量模型；每次取最相关的几段（默认 6 段）连同问题一起发给模型
- 回答里的 [1] [2] 可以点击，跳到对应文章；下方列出全部来源
- 对话历史保存在**当前浏览器**的 localStorage 里（可查看、继续、删除），不会上传；换浏览器或清除网站数据后就没了
- 在文章页提问时，默认优先参考当前这篇
- 也支持 OpenAI 兼容接口（LM Studio 默认 http://localhost:1234，需要在 LM Studio 里打开 Enable CORS）
- 如果网站不是从 localhost 打开的（比如 GitHub Pages），Ollama 需要允许跨域：`OLLAMA_ORIGINS="*" ollama serve`，Mac 应用版运行 `launchctl setenv OLLAMA_ORIGINS "*"` 后重启 Ollama

## 离线记笔记（想加 / 想改的内容）
没网的时候也能记，联网后交给 Claude 处理：
- **网站里**：顶栏的 ✎ 按钮打开笔记。可以选类型（新增内容 / 补充修改 / 图片 / 界面 / Bug / 其他），在文章页会自动关联当前文章；先在文章里选中一段文字再打开，会自动引用那段。支持编辑、删除、标记已处理，红色数字是未处理条数。
- 笔记存在**当前浏览器**里（和打开网站的地址绑定：http://localhost:8000 和 GitHub Pages 上的笔记互不相通）。联网后点 ⤓ 导出成 .md，或点复制，发给 Claude 即可。
- **仓库里**：也可以直接写在根目录的 `INBOX.md`（PyCharm 里就能改），下次说「处理一下 INBOX.md」。
- 网站所有资源（3D 模型、three.js、marked、图标、图片）都在仓库里，离线用 `python3 -m http.server` 打开即可；只有“问 AI”需要本机 Ollama 在运行。

## 目录结构
```
organs.js                        器官清单（首页、配图共用的唯一数据源）
organs/
  external/upper/                外部·上半身：头发、头皮、面部皮肤、眼、耳、唇、颈、肩、手臂、手腕、指甲、胸、核心、背
  external/lower/                外部·下半身：臀、髋、大腿、膝、小腿、脚踝、足
  internal/<系统>/               内部：nervous 神经、oral 口腔、respiratory 呼吸、circulatory 循环、reproductive 生殖、
                                 digestive 消化、endocrine 内分泌、immune 免疫、urinary 泌尿与盆底、skeletal 骨骼
search.js                        模糊搜索：俗称、同义词、拼音、常见症状（想让某个词搜得到，就加在这里）
assets/chat.js / chat.css       “问 AI”对话框：本地检索 + 连接本机 Ollama / LM Studio
assets/notes.js / notes.css     离线笔记（存浏览器，可导出 md）
INBOX.md                         想加/想改的内容收件箱（手写版笔记）
habits.js                        习惯清单（名称、图标、相关器官 id；kind: "good" 为好习惯，"posture" 为体态，"growth" 为成长与心理，其余为坏习惯）
habits/<id>.md                   每个习惯一篇
assets/habits/<id>.jpg           习惯影响部位示意图（tools/make_habit_cards.js 生成）
assets/body/                     2D 人体插图、肌肉区域数据、绘图脚本；body3d.js 为 3D 人体
assets/models/                   3D 人体模型（男、女，glb）
assets/vendor/three/             three.js
assets/icons/                    器官图标
assets/photos/<id>.jpg           每个器官的主图（Unsplash 高清照片，1500×1000）
assets/photos/photos.js          主图来源清单（作者、原图链接）
assets/organs/<id>.jpg           每个器官在人体上的位置图（自动生成）
tools/make_cards.js              配图生成脚本
template.md                      新器官模板
index.html / viewer.html         首页与文章阅读页（纯静态，无需构建）
```

## 新增一个器官
1. 在 `organs.js` 的 `ORGANS` 里加一项：`id`、中英文名、md 路径、外部/内部、上/下半身、区域、系统、在人体图上的位置（`spots` 坐标或 `muscles` 肌肉分组）、图标。
2. 复制 `template.md` 到对应目录，填写内容。
3. 主图：在 Unsplash 挑一张图，把原图地址、照片页面、作者写进 `assets/photos/photos.js`，打开 `tools/fetch-photos.html` 一键下载后裁成 1500×1000 放进 `assets/photos/`。
4. 位置图：`python3 -m http.server 8123` 后运行 `node tools/make_cards.js <id>`（需要 `npm i playwright`）。
5. 提交，例如 `docs: 新增 脾脏`。

## 新增一个习惯
1. 在 `habits.js` 加一项：`id`、中英文名、md 路径、图标、`organs`（受影响器官的 id 列表）。
2. 在 `habits/` 写 md，器官用相对链接，例如 `[肺](../organs/internal/respiratory/lungs.md)`，阅读页会自动变成站内跳转。
3. `python3 -m http.server 8123` 后运行 `node tools/make_habit_cards.js <id>` 生成示意图。

## 内容原则
- 健康建议必须有可靠来源（WHO、各国卫生机构、专业学会指南、同行评审研究），不确定的写“证据有限”，不编造。
- 写清楚何时就医，急症写明“立即就医 / 拨打 120”。
- 本库仅供学习，不能替代医生诊断和治疗。
- 每篇末尾维护“更新记录”；审阅确认后把状态改为“已审阅”。

## 图片与许可
- 3D 人体模型：[open-anatomy-3d](https://github.com/MervinR07/open-anatomy-3d)，CC BY 4.0。Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by open-anatomy-3d, CC BY 4.0. 本仓库未修改模型文件，仅重新着色显示。
- 3D 渲染：[three.js](https://threejs.org)，MIT
- 器官主图：[Unsplash](https://unsplash.com) 照片，[Unsplash License](https://unsplash.com/license)（可免费使用和修改），每篇文章内注明摄影师与原图链接
- 习惯警示图：来自 [Wikimedia Commons](https://commons.wikimedia.org)（公有领域、CC0、CC BY 或 CC BY-SA），作者、许可和原图链接见每篇文章图注和 `assets/habits/photos.js`；已缩放为最长边 1500 像素。重新下载用 `tools/fetch-habit-photos.html`
- 人体插图与肌肉区域：[js-rich-body-highlighter](https://github.com/crmapache/js-rich-body-highlighter)，MIT 许可（见 `assets/body/LICENSE-js-rich-body-highlighter.txt`）
- 器官图标：[Health Icons](https://healthicons.org)，CC0（见 `assets/icons/LICENSE-healthicons.txt`）
- Markdown 渲染：[marked](https://github.com/markedjs/marked)，MIT

## 提交信息约定
`类型: 简述`（中文）：
- `docs`：新增或修改器官内容（例：`docs: 补充膝关节康复动作`）
- `feat`：首页、页面功能
- `fix`：纠错（内容或代码）
- `chore`：结构、模板、杂项

查看某个器官的迭代历史：`git log --follow -p organs/external/lower/knees.md`
