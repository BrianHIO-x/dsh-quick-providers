# dsh-quick-providers 0.3.5

0.3.5：修复「管理快捷供应商」里未勾选 DeepSeek API，第一屏仍强制出现的问题。旧逻辑把 `deepseek-official` 写死为第一屏置顶项、并在勾选为空时回退全部供应商。现改为：只要用户配置过勾选（含主动清空），第一屏严格只显示已勾选供应商；只有从未保存过偏好的全新安装才使用默认首屏。

0.3.4：修复「多智能体协作」开启时副文案变长导致菜单卡片宽度变大几像素的问题。副文案固定为同一字符串、开关宽度固定（38px）、文本区限制宽度不撑卡，外发光收在行内边距内；开启/关闭前后卡片宽高完全一致。

0.3.3：按使用反馈移除模型名下方的简介文字，模型行恢复 27px 紧凑单行，不再请求外部公开模型目录。「多智能体协作」改为真正的滑钮开关：去掉误导性的右箭头，点击立即滑钮切换并带紫色高亮与脉冲反馈，乐观状态即时响应、失败回滚，开启状态行底色常驻淡紫。

0.3.2：根治在 DSH 0.3 中模型菜单仍显示原生控件的问题。原因为可选 Team Remote 使用了 `ctx.remote.agentTeams` 访问，在未单独声明 `remote.agentTeams` 依赖时触发 Cordis 命名空间权限异常，导致座位 entry 被宿主标记 abdicated 并回退到原生菜单。现改用非声明式 `ctx.get('remote.agentTeams')` 可选查询，并新增模拟 Cordis 命名空间权限代理的回归测试。

0.3.1：修复在 DSH 0.3.0-rc.4 中仍显示原生模型菜单的问题。插件不再在注入阶段调用旧版 remoteAccess source，改由座位的 useAccess 和 Host 侧最终鉴权负责，确保自定义座位能正常注册。

0.3.0：接入 DSH 官方 Agent Team 模式。若当前 profile 挂载了 `@deepseek-ai/dsh-agent-team`，模型菜单会显示“多智能体协作”，可直接开启或关闭；状态写回官方 Team projection，不复制或伪造 subagent。未挂载 Team 服务时该行自动隐藏。

0.2.6：模型下方显示一句有来源的用途介绍，不再拿 ID、供应商或推理档位填充。优先提取供应商简介中的用途句；没有说明时，按实际型号与 [OpenRouter 公共模型目录](https://openrouter.ai/api/v1/models) 在本地匹配。无法确认型号或公开目录不可用时留空。

0.2.5：快捷列表和“更多模型”都从当前目录显示一行简介。优先使用供应商说明；缺少说明时展示已声明的推理档位、供应商与模型 ID，不按模型名猜测能力。

0.2.4：深色主题的最高档文字由偏白浅紫 #eadfff 调为更深、更浓的紫色 #b99aee，同时应用于推理卡档位名与右下角档位按钮。

0.2.3 修复：推理卡首次与再次打开时，第一帧直接显示已设置档位，滑钮不从左侧滑入；已选最高档的像素场立即完整绘制，不播放加载揭幕。只有主动调档时才启用滑钮过渡；像素的常态流光继续保留。

0.2.2：“更多模型”二级菜单和推理卡片只在点击时打开，鼠标经过不展开；点击打开后保持展开，支持再次点击、外部点击和 Escape 关闭。最高档升级为五行 Canvas 像素场：独立明灭、右向左簇状流光与进入渐亮，档位文字随调节方向切换。保留 0.2.1 的实色底板、520px 列表和高对比文字。

0.2.1 修复：模型、更多模型和推理卡片使用完全不透明的背景与单层实色边框，不继承宿主的半透明菜单底板或内描边；“更多模型”侧卡默认高 520px，并向上扩展，窗口较小时自动缩短；最高推理档位的文字使用独立的高对比配色并加粗，覆盖滑块标签和右下角按钮。

把 DSH 聊天输入区右下角的模型选择器，换成与 Claude 主题同一套语言的共享座位：
一个 28px 的模型名 + 推理等级，两张紧凑卡片，一条带档位阻尼的推理滑轨。

**0.2.0 是设计纠正版**：0.1.x 的“闪电”额外入口、右下角大弹窗、巨型空态与“当前模型”内嵌卡全部移除。
本插件不再注册 <code>conversation.input.left</code>，而是以更低的插槽优先级**替换**
<code>conversation.input.model</code> 这个 single/session 座位。禁用或卸载插件后，原生模型选择器自动回来。

## 与 0.1.x 的差别

| | 0.1.x | 0.2.0 |
| --- | --- | --- |
| 入口 | 工具栏额外的闪电按钮 | 右下角原生模型座位的替换者 |
| 面板 | 420px 大弹窗 + 当前模型卡 | 248–360px 模型卡 + 264–320px 推理卡 |
| 首屏 | 未收藏时是空态 | 直接列出官方模型，无需先收藏 |
| 推理 | 内嵌在大弹窗里的滑轨 | 独立的紧凑卡，只含等级行、端点与滑轨 |
| 关闭插件 | 原生入口仍在旁边 | 原生座位原样恢复 |

## 界面与交互

### 共享座位

- 一个 28px 高的 inline-flex 盒子，模型名与推理等级是两个独立命中区，间距 2px。
- 模型名 13px、主文字色；等级 13px、次级色，最高档使用高对比紫色并加粗。浅色主题使用深紫文字，深色主题使用更浓的紫色文字（#b99aee）。
- 两个按钮各自有 hover 底板；锁定、只读或会话忙时按原生语义禁用。

### 模型卡

- 锚定共享座位的右边缘，向上展开，间距 6px；内容高度自适应，超长时内部滚动。
- 宽度 248px 起、上限 360px；模型行固定 27px 紧凑单行，只显示模型名与选中/加载标记（不显示模型简介，也不请求外部简介目录）。
- 13px 模型名、11px 描述、11px 分组标题；选中项右侧对勾；分组之间有细分隔线。
- 底部一行“更多模型 >”。
- 没有“快捷供应商”大标题、没有闪电图标、没有巨大空态、没有当前模型内嵌卡、没有底部提示语。
- 模型名本身保留 150ms 悬停展开；仅悬停打开的一级菜单在离开后延迟关闭。点击打开的菜单保持展开。

### 多智能体协作

- 在根 Session 的模型菜单中，若官方 Agent Team 服务已启用，会显示“多智能体协作”开关。开启后使用 DSH 官方共享任务板与 Team 工具；关闭只改变官方 Team 模式，不删除已有任务。
- 开关状态来自当前 Session 的 `agentTeam` projection，写入调用官方 `remote.agentTeams.setEnabled`。子智能体会话或未安装 Team 服务时不显示，不会自行创建 Agent 或写入自定义 Session 事件。

### 第一屏的排序（与上游 level-one 一致）

1. <code>deepseek-official</code> 有模型时排第一；否则 <code>deepseek-account</code>。
2. 追加已收藏的供应商（保持收藏顺序，跳过空供应商）。
3. 既没有官方/账户供应商、也没有可用收藏时，显示所有非空供应商。

因此，只要目录中有可用模型，**首次打开、没有任何收藏时也会直接展示可选项**；
只有目录本身为空、或所有供应商都加载失败时才会出现空状态。

### 更多模型与供应商管理

- “更多模型”只在点击或键盘激活时打开二级卡，悬停不会展开；再次点击可收起。鼠标经过其他模型行或移出卡片不会关闭二级卡。空间不足时翻到左侧，窄屏在同卡钻取。
- 二级卡顶部搜索所有供应商与模型，下面按供应商分组列出全部模型。侧卡默认高 520px，底部对齐一级菜单，向上扩展；小窗口受可用高度约束，搜索和管理入口保留，模型列表内部滚动。
- 底部“管理快捷供应商”是紧凑菜单行，进入后勾选/取消收藏；失效供应商同样显示并可取消收藏。
- 偏好只保存供应商 id，沿用 0.1.x 的 localStorage 键，不丢用户已有收藏。

### 推理等级卡

- 只在当前模型声明了 reasoning 元数据时显示等级按钮；推理卡只在点击或键盘激活后打开，不受悬停触发。
- 独立卡片，264px 起、上限 320px；只含一行“推理等级 <当前档位>”（值紧跟标签），
  两端“更快 / 更强”，以及滑轨。
- 单档模型只显示固定档位，没有滑轨，也不发请求。
- 滑轨：26px 圆角灰槽、主文字色 26% 的填充、4px 刻度点、16×30 白色圆角滑钮；
  最高档隐藏普通填充与刻度，改用 accent 点阵 + 柔光；拖动时滑钮放大 1.1 倍。
- 五行方形像素用一个 Canvas 绘制：每粒独立明灭，簇状流光从右向左穿过；打开已选最高档时立即显示完整像素场，只有主动从其他档调到最高档时才渐亮。绘制上限约 30fps、DPR 上限 2；关闭卡片或离开最高档停止绘制，页面隐藏时暂停，减少动态效果时只画静态帧。
- 档位名称采用两层短过渡：调高时向上切换、调低时反向切换；减少动态效果时直接显示。保留白色滑钮、阻尼与落档柔光。
- 拖动连续跟手，逐段使用 DETENT = 0.8 的阻尼公式，松手就近吸附并**只提交一次**；
  键盘方向键/Home/End 同样一次只提交一档。
- 模型卡与推理卡互斥；点击打开的推理卡不因鼠标移开而消失，也不会被悬停模型名替换。再次点击按钮、Escape 或点击外部关闭；拖动中的 Escape 先取消草稿。

## 实现方式（不是 CSS 隐藏）

- 浏览器入口只注册 <code>conversation.input.model</code>，并显式设置 <code>priority: -100</code>。
  真实 SlotCore 对 single 插槽按 priority 升序取第一个存活项，原生模型选择器保持默认 0，
  所以本插件成为唯一 occupant；没有第二个模型座位，也没有对宿主控件的 CSS 隐藏或 DOM 改写。
- 不注册 <code>conversation.input.left</code>，因此不会出现额外入口。
- 原生的 <code>conversation.input.model.label</code> 与 <code>.options</code> 子插槽声明仍由原生
  entry 持有；本插件不重复声明，避免“一个插槽两个声明者”的加载错误。
- 禁用/卸载时，插槽投影自动回到原生 entry；插件同时移除自己的样式、portals 与监听器。
- 不卸载、不替换原生 model-selection 服务；目录、当前选择、pending 与失败面都来自同一个
  <code>ctx.modelDirectories.directoryFor(sessionId)</code> store。
- owner 的 <code>locked</code> 被遵守；写入前还会再次检查子代理可用性与
  <code>session/selectModel</code> 权限，Host 仍是最终防线。

## 兼容版本

- 针对 DSH 0.3.0-rc.4 的模型座位、Team projection 与 `remote.agentTeams.setEnabled` 契约构建；浏览器回归使用真实 SlotCore 与 Team mock，尚未直接改写活动 Desktop profile。
- package.json 的 engines.dsh：>=0.3.0-rc.4 <0.4.0。
- 依赖官方 single 插槽的 priority 语义、<code>conversation.input.model</code> 座位、
  modelDirectories、session/selectModel、agentTeam projection 与 remote.agentTeams.setEnabled；这些接口变化时可能不兼容。

## 安装

### 预构建 tarball

    dsh plugin --profile <profile> add ./release/dsh-quick-providers-0.3.5.tgz

请使用当前 Desktop 自带的 dsh 命令及对应 profile；不要用另一份全局 dsh 管理 Desktop 的 profile。
0.1.0、0.1.1 与 0.2.0 的 tarball 仍保留在 release/。

### 本地目录

在 DSH Desktop 的插件页选择“添加插件”，输入本项目目录（含 package.json）的绝对路径。
启用后刷新页面；客户端 bundle 需要重新加载页面才会挂载。

不需要新的供应商连接、API Key 或环境变量。

## 使用

1. 右下角出现模型名与推理等级（该模型支持 reasoning 时）。
2. 悬停或点击模型名打开模型卡；第一屏直接可选官方模型。
3. 选择模型会提交一次并关闭卡片；卡片再次打开时停在当前选择。
4. 点击“更多模型”打开全部供应商与搜索；“管理快捷供应商”调整收藏。
5. 点击推理等级打开滑轨；拖动或键盘调整，松手/按键各提交一次。
   成功后卡片保持打开以便继续微调，失败回到宿主确认的档位并显示错误。

**生效时机**：模型与推理等级作用于下一请求；当前生成步骤不受影响。

## 权限与子代理

- 只读连接（无 session/selectModel 权限）不打开卡片；提交前再次读取同一个 access source。
- 被寻址的子代理会话不渲染座位，也不会调用 load/select。
- 普通会话运行中仍可切换下一请求的模型；busy 时模型行禁用，但已打开的卡片保留。

## 存储与隐私

仅保存供应商 id 到 localStorage 键 <code>dsh-quick-providers/preferences/v1</code>：

    {"version":1,"favorites":["provider-id-1","provider-id-2"]}

- 不保存模型、对话内容、API Key、Token、连接配置或任何凭据。
- 存储按浏览器与 origin 隔离；不同浏览器/设备不同步。
- localStorage 不可用或写入失败时，偏好降级为当前页面内存状态并给出提示，不影响模型选择。
- 偏好 JSON 损坏时清洗可用 id 并提示；卸载插件不会自动清除该键。

## 卸载

插件页禁用或移除，刷新页面；或：

    dsh plugin --profile <profile> remove dsh-quick-providers

卸载后右下角恢复原生模型选择器；浏览器中的偏好键保留。

## 开发与验证

要求 Node.js 与 pnpm（本项目使用本机捆绑 Node 24 验证）。

    pnpm install
    pnpm run typecheck
    pnpm run build
    pnpm run check:bundle
    pnpm run test:unit
    pnpm run test:browser
    pnpm run preview
    pnpm run pack

- typecheck：tsc --noEmit，使用官方 0.2.2-rc.2 类型包。
- test:unit：24 项，覆盖供应商过滤/搜索、同名模型不同供应商、推理默认/合法枚举、乱序与未知档位、level-one 排序、
  全目录搜索、DETENT 阻尼的单调性与复位点、偏好损坏与存储失败。
- test:browser：34 项 Playwright，使用**真实 SlotCore**：先注册原生 occupant 与 label/options 声明，再执行真实 apply()，
  断言 winner 是本插件、只有一个模型座位、left 未注册、dispose 后恢复原生、重复启停无残留；
  并在 1280×800 的底部 composer 工具条中验证两张卡的锚定、尺寸、行高、hover/click、跨缝隙、侧卡翻转、窄屏钻取、
  首屏无收藏、失效收藏取消、busy/locked/access、单档、拖动只提交一次、失败回滚、Escape 取消与降级动效；
  并覆盖模型一级菜单 hover 后点击保持、第二次点击关闭、触摸 tap；更多模型/推理卡只点击展开、指针移动不误关；选择失败不误报为加载失败。
  Canvas 回归验证像素内容随时间变化、减少动态效果后静止且可恢复、卡片关闭后停止绘制；另验文字过渡方向与收尾。
  0.2.3 新增首批可见帧采样：中档/最高档首次与再次打开时，滑钮即时位于已选位置、过渡时长为0、最高档像素场已完整可见，打开不提交请求。
  0.2.1 增加宿主半透明变量下背景/边框 alpha=1、浅深主题最高档文字对比度、40 模型长列表、搜索后高度保持和小窗口边界回归。
- test:browser 与 preview 都是**本地夹具**，不是活动 GUI 的安装验证；没有启动替代 DSH 服务器。
- 预览：release/preview-0.2.2-model.png、preview-0.2.2-effort.png，另有 model-dark、effort-light、
  more、more-dark 补充图；截取底部工具栏与弹层区域。动态预览见 release/preview-0.2.2-effort.gif。

## 打包产物

    release/dsh-quick-providers-0.3.5.tgz
    release/dsh-quick-providers-0.3.5.tgz.sha256

tarball 只包含 lib/、cordis.patch.yml、README.md、LICENSE 与 package.json；
src/、test/、scripts/、tools/ 不进入发布包。校验：

    certutil -hashfile release/dsh-quick-providers-0.3.5.tgz SHA256

## 已知限制

- 只针对 DSH 0.2.2-rc.2 做构建与接口验证；其他版本未实测。
- 替换期间，其他插件对 <code>conversation.input.model.label</code> / <code>.options</code> 的贡献不会渲染；
  这两个子插槽的声明仍归原生 entry，禁用本插件后恢复。没有复制或篡改原生声明。
- 不提供供应商连接管理、模型目录缓存或密钥管理；这些仍由 DSH 官方模型设置负责。
- 偏好只记录供应商 id，不记录模型与推理档位。
- 推理滑轨是离散档位选择，不是连续 token 预算；只提交该模型声明的合法 id。
- 主题差异：背景、边框与最高档文字使用独立的实色浅深配色，避免宿主半透明菜单变量影响；
  其余字体与文字跟随宿主，**不声称像素级一致**。
- 未在活动 GUI 中安装；未通过 CDP 对活动页面做只读验证（本机没有现成 CDP 端口）。
  未修改任何活动 profile，未启动新服务器。

## 目录

    src/            Host 与浏览器插件源码
    test/           纯逻辑/存储单测与真实 SlotCore 浏览器夹具
    scripts/        构建、测试构建、打包、预览脚本
    tools/          仅开发用的 asar 提取辅助脚本（不发布）
    lib/            构建产物（发布包内容）
    release/        tarball、SHA256 与预览截图
    test-dist/      测试构建产物（不发布）

## 参考与许可

本项目 MIT。座位盒、模型卡、推理卡与滑轨的视觉参数、level-one 供应商排序与 DETENT 阻尼公式，
改编自 [dsh-claude-style](https://github.com/Nwflower/dsh-claude-style) 的
commit [d9feb535c1ee2b811af7e35562a934ae2b59b1c9](https://github.com/Nwflower/dsh-claude-style/commit/d9feb535c1ee2b811af7e35562a934ae2b59b1c9)
（Copyright (c) 2026 Nwflower，MIT）。

改编范围：seat/menu/effort 布局与尺寸、档位强度排序、DETENT 公式，以及 [matrix-field.ts](https://github.com/Nwflower/dsh-claude-style/blob/d9feb535c1ee2b811af7e35562a934ae2b59b1c9/packages/client/src/features/effort/matrix-field.ts) 的像素场编排、[matrix.ts](https://github.com/Nwflower/dsh-claude-style/blob/d9feb535c1ee2b811af7e35562a934ae2b59b1c9/packages/client/src/features/effort/matrix.ts) 的单 Canvas 绘制方式与档位文字双层切换思路。
不包含上游的 Sodium 引擎、私有字体、角色资源或完整动画调度引擎；本项目使用 React 生命周期与浏览器原生动画接口实现。
完整版权与许可文本见 LICENSE。
