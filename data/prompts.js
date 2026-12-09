// 提示词数据：以后新增提示词，只改这个文件。
// 每条一组 { }，顺序随便放，网页会按日期自动把最新的排在最前。
// 字段说明：
//   id       英文短名，每条不能重复
//   date     发布日期（年-月-日），7 天内会自动显示「新」
//   title    标题
//   note     可选：标题下面的一句小说明
//   cover    可选：封面图路径；没有封面就整行删掉
//   category 可选：分类，先预留，现在不显示
//   text     提示词正文，写在两个反引号 ` 之间，可以直接换行
//
// 一期视频有好几条提示词时，不写 text，改写 prompts（弹窗里会分开显示，各有一个复制按钮）：
//   prompts: [
//     { name: "小标题", where: "可选：贴到哪里", tip: "可选：建议设置", text: `正文` },
//     ...
//   ]

window.PROMPTS = [
  {
    id: "auto-handoff",
    date: "2026-12-06",
    title: "AI 聊久了变迷糊？装上 auto-handoff 插件",
    note: "对话快满时提醒你，一句「交接」就能换新窗口接着聊",
    cover: "images/auto-handoff.webp",
    category: "",
    text: `请帮我安装一个叫 auto-handoff 的开源插件（AI 对话快满提醒 + 一键交接）。每一步都先用中文告诉我你要做什么，需要我决定的地方先问我，不要跳步。

1. 先检查环境
   - 检查电脑上有没有 git 和 Node.js（版本要 18 或以上）。
   - 缺哪个就停下来，用中文告诉我怎么装，等我装好再继续。不要自己去装别的软件。

2. 只从官方仓库下载
   - 官方仓库地址：https://github.com/briansvibe/auto-handoff
   - 地址必须完全一致（作者是 briansvibe），不要用任何镜像、转载或别人改过的版本。
   - 先问我要放在哪个文件夹，再用 git clone 下载到那里。

3. 核对下载的东西
   - 显示最新一次提交的编号和日期（git log -1）。
   - 打开 package.json，确认名字是 auto-handoff、协议是 MIT、没有需要另外下载的依赖。
   - 运行 npm test，所有测试都通过才继续；有失败就停下来告诉我。

4. 先预演，再正式安装
   - 问我要装到哪里：Antigravity、Claude Code、Codex，还是全部。
   - 先运行预演（不会真的改动任何东西）：node scripts/install.mjs --target <我选的> --dry-run
   - 把预演结果用中文列给我看：会复制哪些文件到哪里、会改哪些设置文件。
   - 我同意之后，再正式安装：npm run install:<我选的>（全部就是 npm run install:all）。

5. 装完告诉我
   - 改了哪些文件；如果改了设置文件，备份放在哪里（例如 Claude Code 的 settings.json 会自动留一份 .auto-handoff.bak）。
   - 提醒我新开一个聊天窗口（或重开终端）让插件生效。
   - 告诉我怎么用：聊天快满时它会提醒我，我回一句「交接」就行。

注意：全程不要打印、复制或上传任何密码、token、API key、Cookie 或 .env 里的内容。`
  },

  {
    id: "claude-skills",
    date: "2026-12-08",
    title: "新手先装这 5 个免费 Claude 技能",
    note: "去 AI 味、拷问我、原始人模式、文档技能、自己造技能",
    cover: "images/claude-skills.webp",
    category: "",
    text: `请帮我给 Claude Code 安装 5 个免费技能（Skills）。每一步都先用中文告诉我你要做什么，需要我决定的地方先问我，不要跳步。

1. 先检查环境
   - 确认这台电脑已经装好 Claude Code，并告诉我它的版本号。
   - 检查有没有 git。缺什么就停下来，用中文告诉我怎么装，等我装好再继续。不要自己去装别的软件。

2. 只从官方仓库下载（地址必须完全一致，不要用任何镜像、转载或别人改过的版本）
   - Humanizer（去 AI 味）：https://github.com/blader/humanizer
   - Grill Me（拷问我）：https://github.com/mattpocock/skills 里的 grill-me
   - Caveman（原始人模式）：https://github.com/JuliusBrussee/caveman
   - 文档技能（PPT / Word / Excel / PDF）：https://github.com/anthropics/skills 里的 docx、pptx、xlsx、pdf
   - Skill Creator（自己造技能）：https://github.com/anthropics/skills 里的 skill-creator
   - 先打开每个仓库的 README，按作者写的官方安装方法来装；如果仓库打不开、作者名对不上，或者找不到上面说的技能，就停下来告诉我，不要自己找替代品。

3. 先说清楚再动手
   - 问我要装成「所有项目都能用」（用户级），还是「只给当前项目用」（项目级）。
   - 把要下载的东西、要放到哪个文件夹、会不会改设置文件，用中文列给我看。
   - 我同意之后再开始安装。

4. 装完检查
   - 列出装好的 5 个技能，以及它们各自放在哪里。
   - 提醒我重开 Claude Code 让技能生效。
   - 用一两句话告诉我每个技能怎么叫出来（特别是 Grill Me 要我主动叫它才会启动）。

注意：全程不要打印、复制或上传任何密码、token、API key、Cookie 或 .env 里的内容。`
  },

  {
    id: "notebooklm-exam",
    date: "2026-12-08",
    title: "用 NotebookLM 备考线下笔试",
    note: "4 个用法：考点清单、思维导图、播客、刷题和记忆卡片",
    cover: "images/notebooklm-exam.webp",
    category: "",
    prompts: [
      {
        name: "1. 防漏考点清单",
        where: "聊天框直接发送",
        text: `请担任我的大学期末闭卷考试助教，严格只依据当前勾选的课件内容回答，禁止脑补外部信息。
第一步：按课件顺序逐份扫描，列出一份「一章不漏的完整考点清单」，所有专业术语保留英文原文并附中文解释，每条标注引用角标。
第二步：从中挑出最容易考、也最容易丢分的 5 个核心重点与易错坑，说明常考角度和区别方法。`
      },
      {
        name: "2. 中英双语思维导图",
        where: "Studio → Mind Map 备注栏",
        text: `请根据当前勾选的全部课件生成完整复习思维导图，必须覆盖所有章节的核心概念、分类与逻辑关系，不要省略并列知识点；核心专业术语保留英文原文，其余说明用简洁中文。`
      },
      {
        name: "3. 防省略双人中文播客",
        where: "Studio → Audio Overview 自定义指令",
        text: `请用通俗好懂的中文双人对谈风格讲解当前勾选课件的核心考点，多用生活或真实案例帮助理解抽象概念，关键专业术语保留英文读法。请务必覆盖每一份已勾选课件的核心框架与并列要点，不要为了赶节奏省略任何关键步骤或对比概念。`
      },
      {
        name: "4. 大学真题级刷题",
        where: "Studio → Quiz",
        tip: "建议设置：Number of Questions 选 More，Level of Difficulty 选 Hard，勾选 Show Answer",
        text: `请按大学线下闭卷期末考试的高难度标准出题，覆盖全部已勾选课件，重点考察概念辨析、场景应用与易混点，避免送分题。每道题解析必须直接对照原课件说明正确选项依据与干扰项错误原因，保留英文专业术语。`
      },
      {
        name: "4. 考前记忆卡片",
        where: "Studio → Flashcards",
        tip: "建议设置：Number of Cards 选 More",
        text: `请从已勾选课件中提取所有高频必背核心术语。正面只放 1–5 个词的英文专业术语（不剧透答案）；背面用简洁中文写清核心定义 + 1 句最容易混淆的概念对比或记忆抓手。`
      }
    ]
  }
];
