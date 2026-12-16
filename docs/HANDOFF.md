# Crosskey — 开发交接入口

更新日期：2026-12-09。交接基线：`97bed79`（开始本轮 Photoshop 验证之前）。此文档应随实际结果更新；最新用户要求、当前代码和本轮验收记录优先于历史聊天与 memory。

## 给 Claude Code 的阅读顺序

1. 根目录 `CLAUDE.md`、`AGENTS.md`：项目约定与技能入口。
2. 本文件：范围、产品状态、验证限制、memory 位置。
3. `README.md`：产品介绍、下载和首次使用。
4. `docs/development.md`：运行、架构、保护机制与数据存储。
5. `docs/photoshop-validation.md`：本轮 Photoshop 验证计划、实际结果、尚未完成的实机项目。
6. `docs/install.md` 与 `docs/releasing.md`：安装权限、生产/Preview 区分、发布流程。
7. 修改涉及的代码与测试，见下方“代码地图”。

`docs/decision-log.md`、`docs/user-test.md`、`docs/shortcut-reference.md` 是历史资料：里面的旧 Home/Search/Saved、旧数量、旧通知和旧路径不能当作当前需求。`docs/illustrator-coverage.md` 与对应 JSON 是 Illustrator 参考基线，不代表 Photoshop 覆盖范围。

## 产品是什么

Crosskey 是 macOS 快捷键迁移辅助工具。用户熟悉来源软件的快捷键，在目标软件中选择：

- **Learning**：出现单个目标快捷键，用户自己按下；匹配后给完成反馈，再出现短说明并自动收起。
- **Remapping**：拦截已支持的来源键并提交目标键，出现短暂通知；不是确认文档结果的自动化系统。
- **Recent history**：只记录符合条件的 Remapping 使用，按日期/动作汇总；记录开关独立于映射开关；点击记录看只读资料卡。
- **Achievements**：保留原奖章网格；软件切换只改变查看的集合，不改变当前映射；卡片原位翻面；已解锁卡片背面显示目录里的 `tip` 一句话（2026-12-10 按用户要求撰写，参考 Adobe 帮助页核对），未解锁卡片不能翻面。

浏览器只预览界面，不能拦截 Photoshop/Illustrator 的真实输入。原生 App 才包含全局监听与按键提交。不要用网页、SSR、假键盘或假历史记录冒充跨应用实测。

## 当前任务与明确边界

用户已同意先做 Photoshop 实测与修复；先写好这份交接，再开始测试。在当前代码上小步修改，不重写项目。

本轮优先检查现有 Photoshop 的 10 项（4 项转换、5 项共用键、1 项无直接映射），不要把“9 项可执行/共用”说成全量覆盖或已逐项验证。初始目录中的 `verified` 全为 `false`。

老师反馈中，之后可讨论中性总开关命名和 Remapping 通知的尺寸/品牌感；本轮先完成 Photoshop，不能因会议原文而自动实现全部建议。等级、证书、奖励、分享、反向软件映射、自定义导入暂缓。老师希望双键帽，但用户先前要求去掉 Remapping 键帽；此设计分歧要先展示方案，不擅自改 Learning 卡。

## 已记录、尚未实现的需求

用户提出、先记录，尚未排期或实现（2026-12-09）：

1. **目标软件自动切换**：根据当前前台软件自动设置 To（在 Illustrator 中自动变为 Illustrator，在 Photoshop 中自动变为 Photoshop），避免选错目标导致“不工作”。起因：用户在 Illustrator 中使用，面板目标仍是 Photoshop，映射完全不触发。实现时注意：现有 `setPair` 会把总开关重置为 Off、取消队列并清空 Learning，自动切换不能沿用这一行为；只在切换到受支持的 Adobe 软件时改变，其他软件保持不变。
2. **菜单栏面板键盘切换**：Learning / Remapping 可用左右方向键切换；其他选项（From/To 等）以后也可考虑键盘切换，待讨论。
3. **Collection 奖章定稿（2026-12-10）**：用户选定 A · Flat lilac：完全扁平无高光/阴影；浅紫外圈 `#ddcdf3`、更浅紫面 `#f3edfc`、深紫图标 `#6500ff`；两条短飘带 `#b787f2` 紧贴奖牌，出口处折痕 `#9a68dd`；未解锁同形浅灰。悬停保持原位翻面动画。
4. **奖赏系统重做**：Collection 前端已实现（2026-12-10，分支 `photoshop-remap`）：每个软件一张卡片切换、城堡插画等级（Starter/Beginner/Intermediate/Advanced/Expert，按数量四等分）、Shortcuts 行内搜索、可收起分组、卡片背面一句话 + Figma 键；Illustrator 排在前面；每次进入页面或切换软件播放庆祝动画；Illustrator 用 Crosskey 紫色，Photoshop 页面整体用 Photoshop 蓝（用户确认保留，底部导航栏仍为紫色）。原生端 Learning 初见解锁、重复完成短确认、同键卡片初见解锁已实现（2026-12-10，`ba9b733`）；彩带庆祝用户决定不做；仍待 originals 解锁路径与真实数据；Remapping 初见是否解锁待用户决定。

5. **隐藏挑战（2026-12-15 接入）**：每个 Collection 分组一条浅紫横幅（`HiddenChallenge.tsx`，徽章探出顶部；start / progress / near（已开始且差 ≤3）/ ready / soon / done）。数据在 `src/lib/challenges.ts`：目前只有 Illustrator · Edit & select 的 **Transform Again**（⌥ 拖一份 → ⌘D ×3）有步骤，其他组只有图标（sparkling / loop / eye），集满显示 “Its hidden challenge is on the way”，不弹通知。通知 `ChallengeNotice.tsx`：分组刚集满（Learning 卡收起后）出现 Release / Later；Release → 徽章起跳落地、少量彩纸 → 步骤拉开；步骤只由原生 `ChallengeTracker.swift` 按真实输入推进（Option 拖动、非重复 ⌘D），挑战进行中目标软件的按键全部原样透传、Esc 不关通知；完成后 “Unleashed!” 并记录 `state.challenges[app:group] = done`。Collection 横幅的 Release 会切到目标软件并直接打开步骤。演示存档已调为 Edit & select 13/14（只差 Copy ⌘C），Restore/Reset 一并恢复挑战状态。待实机验证；菜单栏红点未做；全屏释放未定。

## 待完成清单（用户已确认要做，2026-12-10）

按用户要求先记录，之后逐项处理；每项做之前先和用户确认范围。

**Collection 原生接入**
1. ~~Learning 初见解锁（含同键卡片）~~：已实现（`ba9b733`）。第一次：奖章落下 + 光芒 + 说明展开；再次完成：奖章静止、无说明、1.5 秒收起；同键（V → V）在 Learning 中第一次按下时解锁并只出现一次完成卡，之后不再提示。待实机验证。
2. ~~解锁/升级彩带~~：用户决定不做（2026-12-10）。`CelebrationLayer.tsx` 与原生庆祝面板仍在但不会触发。
3. ~~originals 隐藏组~~：已实现（2026-12-10）。数据在 `src/data/originals.json`，按 Adobe 默认快捷键页核对；Make blend（⌘⌥B 与 Figma Detach instance 冲突）换成 Make compound path（⌘8）。Crosskey 开启、目标软件在前、非文字输入时，第一次按下即解锁（Learning 与 Remapping 都算），出现一次“Only in …”完成卡。待实机验证。
4. 待用户决定：Remapping 中第一次遇到是否也解锁。

**一开始提出、尚未处理**
5. Photoshop 10 项实测与修复（已暂停，见 `docs/photoshop-validation.md`）。
6. ~~目标软件自动切换~~：已实现（`ba56c48`），切到 Illustrator/Photoshop 时 To 跟随，不关总开关、不改模式。待实机验证。
7. ~~菜单栏面板方向键切换~~：已实现（2026-12-10），面板打开时 ← 选 Learning、→ 选 Remapping（无修饰键；原生菜单展开时不拦截）。待实机验证。
8. 老师反馈：去掉 “Figma Mode” 命名、改为中性总开关；Remapping 通知尺寸和品牌感（双键帽方案需先给用户看，不擅自改 Learning 卡）。
9. ~~`notification.css` 小字号统一~~：11/12/13px → `--text-small`，20px → `--text-heading`。Learning 等待卡的大标题 40/28px 和目标键 27px 按用户“front waiting 保持原样”保留。
10. `TextEntryGuard` 已复查：焦点未知时保护（不转换）是有意的保守行为，不放宽。本机日志只出现两次短暂的 `focus unknown`，之后均为 `protected=false`；诊断行现加入 `app=` 目标名，Photoshop 实测时据此判断是否常驻。
11. 讨论：Learning 提示卡里的奖章是否也换成 Collection 的 A 样式。
12. 可选：每一级城堡插画加入细节变化（多一座塔、多一面旗等）。
13. 演示数据（2026-12-10，用户要求）：Preview 的 UserDefaults 里预先解锁了 17 张不常用卡片（Illustrator 14 张、Photoshop 3 张，带 `"demo": true`），让两个集合从 Beginner 开始；常用演示卡 Scale、Rectangle、Line、Slice 已按用户要求重新锁上（备份在临时目录），演示时可出现第一次解锁效果。删除时只删带 `demo` 的条目。

## 已确定的设计约定

- 整个产品界面用英文，日期也明确采用英文格式。
- 保留白底、现有网格和 4px 间距体系；同用途使用同字号/字重，不不断增加新字号。
- 现有 logo 配色：深紫 `#6500ff`、浅紫 `#b787f2`，黄绿 `#c6d422` 克制地用于开启状态。
- Learning 等待卡只有目标动作名和一个目标键帽；来源键是普通文字，动作标题不显示 `Frame → Artboard` 这种关系串。
- 完成说明在匹配目标键之后出现，不要求滚动，不加“我学会了/继续”按钮。
- 卡片背面只用一句自然、具体的 `tip`（目录 JSON），不要扩写成教程；改动前先给用户看。
- 不把原先移除的 Home/Search/Saved、闪电、状态勾或关闭 X 加回来。

## 当前映射与代码地图

只实现 `Figma → Illustrator` 和 `Figma → Photoshop`。`setPair` 原生校验同样限制这两条方向；不要添加看似可选但无目录支持的来源软件。

- `src/data/figma-to-photoshop.json`：Photoshop 10 项目录、说明、限制与验证标记。
- `src/data/figma-to-illustrator.json`：Illustrator 目录；159 项分类不等于159项自动映射。
- `src/lib/shortcuts.ts`、`desktop/ShortcutPolicy.swift`：按键解析、物理键位、别名和事件过滤。
- `desktop/main.swift`：CGEventTap、应用识别、状态切换、权限、原生面板、bridge、Learning 跟进及 History 入口。
- `desktop/TextEntryGuard.swift`：文本编辑/画布 Type 工具保护，Escape 清理等。
- `desktop/Remapping.swift`：目标序列、生成事件标记、目标 PID、执行队列和取消。
- `desktop/CompletionTracker.swift`：目标序列匹配；匹配按键不代表真的完成编辑或掌握技能。
- `desktop/RemapHistory.swift`：本地不可变按键快照、500 条上限、记录开关。
- `desktop/ModePopover.swift`：原生菜单栏面板。
- `src/bridge/{types,index,local,desktop}.ts`：React/原生协议；浏览器和原生数据分开。
- `src/components/{HintLayer,ShortcutHint,ShortcutNotice,RemapToast}.tsx` 与 `useNoticeLifecycle.ts`：通知路由、生命周期与测量。
- `src/lib/learning.ts`：完成后短说明与阅读时间。
- `src/screens/`：三个页面；`src/components/AchievementCard.tsx` 是翻面模板。
- `src/styles/{tokens,app,daylight,controls,notification}.css`：字号/颜色、原网格、交互与通知。
- `desktop/tests/main.swift`、`scripts/test-{desktop,history,catalog}.mjs`：自动化检查。

## 本机运行、权限和数据

仓库：`/Users/kiara/Desktop/shortcut`。远端：`https://github.com/Kiara-Li/shortcut`，分支 `main`。

已使用的 Preview App：`/Users/kiara/Desktop/shortcut/desktop/build/staging/Crosskey Preview.app`，bundle ID `design.kiara.shortcut.preview`。

生产 App：bundle ID `design.kiara.shortcut`；发布构建位于 `desktop/build/release/Crosskey.app`。两种身份的辅助功能授权、偏好与活动相互独立。另有历史 `Shortcut Preview.app`，与新 Preview 可能共用 bundle ID；操作时使用完整路径，不能只凭显示名或 bundle ID 猜测进程。

先检查已运行、已授权的版本，再决定是否重建。Ad-hoc 重签名可能使原有 Accessibility 授权失效；避免反复替换后反复要用户验证。用户自行完成 Touch ID/密码，不能索取或代填密码。不要绕过 Gatekeeper、不要直接修改系统 TCC 数据库。

原生数据在对应 bundle ID 的 macOS UserDefaults 中；浏览器使用 localStorage key `shortcut-translator/v1`。调查前只读备份到临时目录，不重置真实历史/成就，不把它们打包或提交。诊断日志是 `~/Library/Logs/Crosskey Preview/diagnostics.log` 或 `~/Library/Logs/Crosskey/diagnostics.log`，本地查看即可，不默认公开上传。

## 常用命令

```sh
npm ci
npm run dev
npm run lint
npm run build
npm run test:catalog
npm run test:history
npm run test:desktop
npm run desktop:build -- --staging
npm run desktop:open -- --staging
npm run desktop:release -- --version=0.1.0-beta.2
```

需要 Node.js 24、macOS、Xcode Command Line Tools。原生测试构造 Quartz 事件但不向其他 App 发送；需要 WindowServer 访问。它们通过也不能证明真实 Photoshop 编辑结果。

`npm run desktop` 会构建并启动生产身份；测试一般优先现有 Preview。新版本号这里只是命令示例，未授权自动发布新 beta。

## Memory 在哪里，怎样使用

本机 Codex 的 memory **不在此 Git 仓库内**：

- 总索引：`/Users/kiara/.codex/memories/MEMORY.md`
- 总览：`/Users/kiara/.codex/memories/memory_summary.md`
- 分轮摘要：`/Users/kiara/.codex/memories/rollout_summaries/`
- 原始会话：`/Users/kiara/.codex/sessions/`；索引中的 `rollout_path` 指向具体记录。

同一台电脑且有访问权限时，可在索引里定向搜索 `Crosskey`、`Native macOS Shortcut`、`Photoshop`，再只读相关摘要。不要全文读取或复制其他项目/申请/邮件的私人 memory。跨电脑、Cloud 或只有 GitHub checkout 时，这些路径不可用；应依靠本文件、当前代码和验收文档继续，不能假设拥有聊天记忆。

Memory 是历史线索，可能过时，尤其旧版显式查询流程不等于现在的 Learning/Remapping。必须重新确认当前代码、权限、应用状态和实际文档上下文。不要把私人 memory、原始聊天、会议全文或本机偏好提交到 GitHub。本轮是在仓库中写交接文档，并非修改全局 memory。

## 验证、交付和发布纪律

- 在自己新建的临时 Photoshop 文档测试，不修改用户原作品。先确认选中了可编辑图层；变换/复制不可用可能是上下文问题，并非监听器坏了。
- 分开记录：目录校验、自动化测试、UI 自动化输入、实体键盘全局路径、实际文档变化、重新启动后的持久化。
- 自动化输入可能被 macOS/Adobe 当作合成事件；没有触发不能直接断言用户的实体键失效，反之也不能由 UI 结果推断物理路径已经通过。必要时请用户做一次明确的短按键测试。
- 默认保护文字输入、其他 App、Secure Input、关闭状态；禁止为了“通过测试”取消这些保护。
- 修复后运行相关回归及 `npm run lint`、`npm run build`，实测记录写进 `docs/photoshop-validation.md`。
- 提交有范围的源代码/文档，不包含 `node_modules/`、构建目录、环境文件、私人状态或已有无关文件。目前有 `.crosskey-export-tmp/` 与 `11/Frame 1.png` 未跟踪，不要自动加入。
- GitHub Desktop 曾可推送；`gh` 曾不可用，CLI HTTPS 曾缺少凭据。操作时重新检查，不索取/打印 token。推送后核对远端 SHA，不把本地 commit 当作发布成功。
- 已发布 beta 基线：`v0.1.0-beta.1`，标签指向 `97bed79`，DMG/ZIP/SHA256SUMS；ad-hoc 签名、未 Apple 公证。发布打包和匿名下载曾验证，不代表跨机运行或 Photoshop 全功能验收。

## 可直接发给接手者的开场指令

> 请先读根目录 CLAUDE.md、AGENTS.md、docs/HANDOFF.md、docs/development.md 和 docs/photoshop-validation.md。先检查当前 git diff 和现有已授权 Preview App，在原代码上继续 Photoshop 验证与修复。不要重写项目，不要把会议中所有建议一次性实现，不要把自动化测试通过说成真实跨应用按键已经通过。卡片背面用目录里的 `tip` 一句话；保留现有网格与 Learning 样式。完成后更新验收记录并说明已验证和仍待验证的项目。
