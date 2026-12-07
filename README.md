# Body-Nature · 人体器官知识库

长期维护的个人知识库：**每个器官/部位一个 Markdown 文件**，包含示意图、如何保护、如何提升，并用 git 记录每次迭代。

## 使用
- 打开首页：本地运行 `python3 -m http.server` 后访问 `http://localhost:8000/`，或部署到 GitHub Pages（Settings → Pages → 选择分支根目录）。
- 首页是可点击的人体 SVG，点击部位会通过 `viewer.html` 渲染对应的 md。
- 也可以直接在 GitHub 上浏览 `organs/` 下的 md。

## 目录结构
```
organs/
  external/{upper,lower}/        外部：上半身 / 下半身（皮肤、肌肉、骨骼等）
  internal/<系统>/               内部：呼吸、循环、消化、神经…
assets/organs/                   器官图片（优先自绘 SVG 或开源许可图并注明出处）
template.md                      新器官模板
index.html / viewer.html         首页与 md 渲染页（无需构建）
```

## 新增一个器官
1. 复制 `template.md` 到合适目录，例如 `organs/internal/circulatory/heart.md`，填写各节。
2. 把图片放进 `assets/organs/`，并在 md 里注明来源与许可。
3. 在 `index.html` 的 `REGIONS` 数组里添加一项（`page` 填 md 路径；已有“计划中”的项把 `page` 补上即可）。
4. 提交。

## 内容原则
- 健康建议必须有来源（WHO、权威医学机构、综述等），不确定的内容写“证据有限”，不要编造。
- 本库仅供学习，不能替代医生诊断。有症状请就医。
- 每篇末尾维护“更新记录”。

## 提交信息约定
`类型: 简述`（中文），类型包括：
- `docs`：新增/修改器官内容（例：`docs: 补充心脏运动建议`）
- `feat`：首页/页面功能
- `fix`：纠错（内容或代码）
- `chore`：结构、模板、杂项

查看某个器官的迭代历史：`git log --follow -p organs/internal/respiratory/lungs.md`
