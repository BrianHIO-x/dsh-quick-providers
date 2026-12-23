# 0.3.5 验证记录

- 修复 `levelOneSections` 无视勾选强制 `append(leadingProvider(groups))`（DeepSeek API 取消勾选仍置顶出现），以及勾选为空时回退显示全部供应商的问题。
- 新增 `hasSavedPreferences` 语义（默认 `favorites.length > 0`；ModelSeat 结合 localStorage 键存在与否及本次会话内的勾选/清空操作维护）：已配置时严格只输出 `favorites` 中的非空供应商，清空后显示「未勾选快捷供应商，可通过下方「更多模型」添加」，从未保存过的全新安装保留原默认首屏。
- 类型检查、24 项单测、39 项浏览器测试全部通过。已通过 `plugin_manager` 在当前 profile 重新加载（`application: applied`）。
- 活动桌面窗口实测：localStorage 偏好为 `favorites: ["aiapi","workbuddy"]`，打开第一屏实际分组为 `["ChatGPT","WorkBuddy"]`，未勾选的 DeepSeek API 不再出现。菜单恢复关闭，临时 9229 调试端口已关闭确认。
- 安装包：`release/dsh-quick-providers-0.3.5.tgz`，31398 字节，SHA256 `125f716a4a43910cd967c12206c0e494bc28fe034fa6da0d9718feb5d9df9c94`。

---

# 0.3.4 验证记录

- 修复 Team 开启时副文案变长，在 `width: max-content` 卡片中撑宽 UI 的问题。
- 副文案固定为「通过共享任务板协调多个智能体」不再随状态改变；开关轨道 `flex: 0 0 38px` 固定，行加 `box-sizing: border-box` 与 `overflow: hidden`，文本区 `flex: 1 1 0; min-width: 0`，常态光晕收在 8px 内边距内。
- 回归测试对比初始关闭、切换开启并等过渡结束、切回关闭三种状态的卡片宽高，结果完全一致且文案不变。
- 类型检查、24 项单测、38 项浏览器测试全部通过。已通过 plugin_manager 在当前 profile 重新加载 0.3.4（`application: applied`）。
- 安装包：`release/dsh-quick-providers-0.3.4.tgz`，31092 字节，SHA256 `efd41069f72e7848c9db13fe13e74ae1930c435e8fc3c075232db11d2990079d`。

---

# 0.3.3 验证记录

## 最终验证结果

- 类型检查、24 项逻辑/存储单测、38 项浏览器测试全部通过（含单行 27px、两个菜单无简介、零外部目录请求、Team 滑钮开关状态/滑钮位移/脉冲与 reduced-motion 可辨识性）。
- 活动 Desktop 真实窗口 DOM 验证：`modelRowDescCount: 0`、`rowHeights: [27,27,27,27]`、`teamSwitchCount: 1`、`chevronCount: 0`，菜单验证后恢复关闭；临时 9229 调试端口已确认关闭。
- 安装包：`release/dsh-quick-providers-0.3.3.tgz`，30952 字节，SHA256 `17415f44e9af25e3923b332503991c665f748f7d818d1b1e658b50aba32283ba`。


- 按用户要求移除模型名下方的简介文字：ModelRow 只渲染模型名与选中/加载标记，恢复 27px 紧凑单行。
- 删除 `src/client/modelDescriptions.ts` 及公开目录拉取逻辑，打开模型菜单不再发起 OpenRouter 请求。「多智能体协作」开关行保留。
- 测试更新为验证两个菜单均无 `.dsh-qp-row-desc`、行高 27px、无公开目录请求。
- Team 行改为滑钮开关（38×22px 轨道 + 16px 滑钮），点击乐观切换并触发滑钮弹性位移、紫色轨道发光与 520ms 脉冲；开启时行底色与标题色同步高亮，去掉 `>` 导航箭头。覆盖乐观切换、轨道/滑钮状态、reduced-motion 下状态仍可辨识的测试。

---

# 0.3.2 验证记录

## 根因（已在活动 Desktop 窗口实测定位）

- 插件 Host 行一直 active，client.js 请求返回 200 且包含最新代码，样式也已注入，但 `entriesOf` 中存在 ModelSeat（priority -100）而 `entriesOfSlot` 只返回原生 ModelSelect——即 entry 因异常被宿主 `abdicated`。
- 在活动窗口离屏调用 `entry.inject(sessionId)` 抓到原始异常：`Error: cannot get property "remote.agentTeams" without inject`（`src/client/index.tsx` 的 `ctx.remote?.agentTeams`）。Cordis 0.3 对 `ctx.remote` 子命名空间有独立 inject 检查，仅声明 `remote` 不够。
- 修复：改用非声明式可选查询 `ctx.get('remote.agentTeams')`（已在活动窗口实测返回带 `setEnabled` 的命名空间且不抛错），顶层 inject 收敛为 `slots`、`modelDirectories`、`sessions`。

## 验证

- 新增模拟 Cordis 命名空间权限代理的回归测试，先稳定复现一字不差的报错（红），修复后通过（绿）。
- 类型检查、24 项单测、39 项浏览器测试全部通过。
- **活动 Desktop 真实窗口验证**：加载 0.3.2 后，`conversation.input.model` 的 `data-plugin` 为 `dsh-quick-providers`，`.dsh-qp-root` 数量为 1；展开模型卡可见模型列表、简介和「多智能体协作」开关（`aria-checked="false"` 与真实 Team 状态一致、未禁用），验证后恢复菜单关闭状态，未改动模型或 Team 设置。实机局部截图：`release/preview-0.3.2-live-menu.png`。
- 临时本地调试通道已关闭（9229 不再监听）。
- 安装包：`release/dsh-quick-providers-0.3.2.tgz`，32125 字节，SHA256 `58c4c4ab9a7830b94ac3eb9726f2be695822f0467b3753e9a4a67c88785b561a`。

---

# 0.3.0 验证记录

- 已接入 DSH 官方 Agent Team 模式：当当前 Session 存在 `agentTeam` projection 时，模型菜单显示“多智能体协作”开关；写入调用 `remote.agentTeams.setEnabled`，Team 服务缺失或子智能体会话时隐藏。未创建自定义 Agent、未写入自定义 Session 事件。
- 当前 Desktop 安装版本已核实为 DSH 0.3.0-rc.4；package engines 与 peer/dev 依赖已对齐到 0.3.0-rc.4 / Cordis 4.2.1 / React 19。
- 类型检查通过；24 项逻辑/存储单测通过；38 项浏览器测试通过，其中新增 Team 开关显示/切换和服务缺失隐藏回归。
- 构建、bundle 检查和打包已在最后修正注入断言后重跑。

---

# 0.2.6 验证记录

- 快捷列表和“更多模型”只展示来自供应商或可匹配公开型号的单句说明。优先选用途句，对可完整提取的公开截断列表保留已确认用途；未知、不唯一、无可靠资料的型号不展示简介。
- 匿名公开目录请求不包含本地型号或会话数据，页面内共享缓存；验证了实际接口、Chromium 跨域读取，以及最终提取器对 DeepSeek V4 Pro 和 GPT-6.2 Sol 的实际输出。
- 类型检查、24 项单测、36 项浏览器测试和包内容验证全部通过。覆盖供应商优先、动态增删、精确匹配、歧义、截断和网络失败。
- 交付：release/dsh-quick-providers-0.2.6.tgz，30859 字节。SHA256：9af16f405c9ae7e7a3405d0caef133947ef0b9115ed92effdbae39b3b65b6c74。未更新活动 profile。

---

# 0.2.5 验证记录

- 快捷列表和“更多模型”中的所有模型均显示单行简介。使用目录给出的说明；缺失或仅有空白时，使用当前供应商、模型 ID 和已声明的推理档位，不要求维护模型名单。
- 确认两张打开的菜单随模型目录快照增删同步更新。保留 34px 双行、完整简介悬停提示和侧卡翻转。
- 类型检查、24 项单测、35 项浏览器测试、构建及打包验证全部通过。
- 安装包：release/dsh-quick-providers-0.2.5.tgz，29141 字节。SHA256：cfa92c995866f536cb504df90752b7189d48a61750284713927b7ef62b4a39de。未更新活动 profile。

---

# 0.2.4 验证记录

仅将深色主题的最高档文字从 #eadfff 加深为 #b99aee，覆盖推理弹层与右下角档位名。浅色主题与滑块点阵、滑钮保持原样。

构建与 bundle 隔离检查通过；现有浅深色可读性及首次/再次打开回归 3/3 通过（3.1秒）。深色文字与卡片背景对比度约 5.92:1、与展开按钮背景约 4.67:1；按本次更深紫色要求，将深色测试下限调整为 5.5:1 与 4.5:1，浅色下限保持 7:1 与 6:1。已查看实际浏览器夹具的深色预览。

交付包：release/dsh-quick-providers-0.2.4.tgz，28894字节。

SHA256：ebe8038de79b85a34f543e1f46ca5bc9135a7be2f2daec9f82eb1b22e13ca367

未更新活动 profile；旧发布包保留。

---

# 0.2.3 验证记录

由主代理直接实现与验证，没有使用子代理。

- 首次与再次打开推理卡时，第一批可见帧就显示已选档位；初始宽度测量不再触发滑钮从左侧滑入或填充过渡。只有主动交互后才启用滑钮过渡。
- 已选最高档打开时，Canvas同步绘制完整像素场；不重播入场渐亮。主动从其他档位调入最高档仍可显示渐亮，常态像素流光保留。主题切换、页面恢复或宽度变化不重播揭幕。
- 新增逐帧测试：中档与最高档各执行首次/再次打开，首批可见帧中实际translate与目标位置误差不超过1px、transitionDuration为0、最高档像素场已含足量非透明像素；打开不提交任何请求。
- 类型检查与测试夹具构建通过，首次针对性4项回归通过。完整回归发现媒体偏好已变但事件未送达时状态可能未同步，已在帧回调补齐静态帧与状态收尾。相关2项连续执行3轮，6/6通过。
- 最终完整浏览器回归34/34通过（22.2秒）；构建、bundle检查与打包通过。lib/client.js为83271字节。纯逻辑无改动，未重复此前24项逻辑/存储单测。
- 取消动态预览脚本中用于掩盖初始滑入的220ms等待；实际回归以首批可见帧采样为准，不以延时截图判断。

交付包：release/dsh-quick-providers-0.2.3.tgz，28822字节。

SHA256：22a17dea025b1e7f729bda5854520a70ad1991d85abd3d01df0d5e5dad6edede

包内容仅package.json、README.md、LICENSE、cordis.patch.yml、lib/index.js、lib/client.js，旧版本包保留。验证为本地浏览器夹具及真实DSH SlotCore，尚未更新用户活动profile。

---

# 0.2.2 验证记录

本次由主代理直接实现与验证，没有使用子代理。

## 行为与特效

- 更多模型二级菜单和推理卡只允许点击或键盘激活，悬停不打开；点击打开后保持展开，再次点击触发器、点击外部或 Escape 可关闭。鼠标经过其他模型行不再收起二级菜单，经过模型名不再替换已打开的推理卡。
- 模型名的一级菜单仍保留原有悬停意图，只有它由悬停打开时才使用离开延迟关闭。
- 阅读上游 dsh-claude-style 在 commit d9feb535c1ee2b811af7e35562a934ae2b59b1c9 的 effort/matrix-field.ts、matrix.ts 与 name-swap.ts 后，改编为本插件的 React Canvas 像素场和方向文字过渡。LICENSE 已更新改编范围与 MIT 署名。
- 五行方形像素独立明灭、簇状流光右向左移动，进入最高档时有错落渐亮；一个 Canvas、DPR 上限2、绘制上限约30fps。卡片关闭/离开最高档取消帧循环，页面隐藏暂停，减少动态效果时只绘制静态帧。
- 档位文字使用双层方向过渡，向强档上移、弱档反向；静态偏好下直接显示。滑块阻尼、松手一次提交、失败回滚与高对比文字继续保留。

## 本轮执行证据

- 类型检查通过。测试监测 clearRect 使用无重载签名，修正过一处仅测试代码的类型问题。
- 测试夹具构建通过。
- 先执行点击模式/像素场/文字过渡4项针对性测试，4/4通过。
- 完整浏览器回归33/33通过，约17.8秒。包含真实DSH SlotCore的替换与恢复、实色背景、520px侧卡、触屏、点击/悬停隔离、推理滑块和错误路径。
- Canvas测试比较实际像素帧：运行时内容变化，减少动态效果后内容静止，恢复偏好后继续；关闭卡片后保留Canvas引用监测绘制计数不再增加。
- 文字切换测试确认当前档位、方向、旧词过渡和清理，减少动态效果时动画关闭。
- 构建与bundle检查通过；lib/client.js为82311字节UTF-8，单一factory，平台共享React。
- 纯逻辑模块无行为变动，未重复执行此前通过的24项逻辑/存储单测。
- PNG预览生成并查看；动态预览由脚本采集30帧PNG后用Pillow合成GIF，release/preview-0.2.2-effort.gif为223658字节，仅作本地测试页效果展示。
- 打包通过，包内仅package.json、README.md、LICENSE、cordis.patch.yml、lib/index.js、lib/client.js。保留旧版本包。

## 安装包

release/dsh-quick-providers-0.2.2.tgz：28366字节。

SHA256：f99b97ec694e062619086dd8167ce7edec3b4005b920396b5ded105c8c83484c

## 边界

本轮验证在本地浏览器夹具中完成，使用真实DSH 0.2.2-rc.2 SlotCore，未更新活动profile、未修改DSH宿主或启动替代服务器。不是上游整套动画调度引擎的直接移植，也不宣称像素级一致。

---

# 0.2.1 验证记录

本次由主代理直接修改、运行检查和打包，没有调用子代理。

## 修复内容

- 模型、更多模型、管理与推理弹层使用独立实色背景和边框，去掉宿主菜单透明色与内描边阴影的继承。浅色背景 #fffefc、边框 #cfcac4；深色背景 #2b2c30、边框 #55565e。弹层 opacity 为 1，无 backdrop-filter。
- 更多模型/管理侧卡默认高 520 CSS px，底部尽量对齐一级菜单并向上扩展；小窗口高度上限为视口减 16px。搜索栏、管理入口固定在卡片内，模型列表滚动。窄屏钻取页使用同样高度策略，并受输入区上方可用高度限制。
- 最高推理档位文字使用独立颜色并以 600 字重显示：浅色 #6841a6，深色 #eadfff。滑块内档位与右下角档位按钮同时修复；点阵与滑钮颜色保持独立。

## 本轮实际执行

1. 类型检查：node node_modules/typescript/bin/tsc --noEmit，通过。
2. 测试夹具构建：node scripts/build-tests.mjs，通过。
3. 新增的 4 项浏览器回归先单独运行，通过。
4. 完整浏览器回归：node node_modules/@playwright/test/cli.js test，31/31 通过。
5. 构建：node scripts/build.mjs，通过。lib/client.js 为 76211 字节（UTF-8 文件大小）。
6. 发布模块检查：node scripts/check-bundle.mjs，通过；单一 dsh-quick-providers factory，apply/inject 导出与 React 平台共享模块正常。
7. 预览：node scripts/preview.mjs，通过；release/preview-0.2.1-*.png，已查看深色更多模型、浅深色最高档滑块截图。
8. 打包：node scripts/pack.mjs，通过；包内仅 package.json、README.md、LICENSE、cordis.patch.yml、lib/index.js、lib/client.js。

本轮没有修改供应商过滤、档位排序、偏好存储等纯逻辑，因此未重复运行此前已通过的 24 项纯逻辑/存储单测。

## 新增回归证据

- 浅深主题分别注入带 alpha 的 --dsw-specific-menu 与 --dsw-alias-border-l2，以及 inset 宿主阴影；模型卡、更多模型侧卡和推理卡的 computed background/border alpha 仍为 1，opacity=1，backdrop-filter=none，box-shadow 不含 inset。
- 最高档滑块文字与卡片背景对比度至少 7:1；右下角最高档文字与按钮/输入区背景至少 6:1；字重为 600。
- 40 模型长列表在桌面侧卡中高 520px，列表可视区域超过 400px，内容内部滚动；搜索无匹配时卡片不塌缩。
- 窗口高度缩至 400px 后侧卡仍在上下 8px 边界内；420×480 窄窗口中的更多模型页保持可用搜索/管理入口，卡片高度超过 250px且不越界。
- 既有原生模型插槽替换/禁用恢复、悬停点击、侧卡跨缝、触屏、键盘、推理提交与失败回滚测试全部通过。

## 交付

release/dsh-quick-providers-0.2.1.tgz：25846 字节。

SHA256：c738917ce76d3e9ae89565eeabd93711d9bd0448b1cdef32b6d71769548356db

SHA256 文件：release/dsh-quick-providers-0.2.1.tgz.sha256。

旧版本安装包保留。

## 验证边界

测试与预览均使用本地浏览器夹具及真实 DSH 0.2.2-rc.2 SlotCore，包含故意设置的半透明宿主变量；尚未将 0.2.1 安装到用户活动 profile，没有修改 DSH 宿主或启动替代服务器。用户截图已经证明 0.2.0 可在其实际界面挂载，本轮只声明上述修复的本地验证结果。
