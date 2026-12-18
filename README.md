<div align="center">

# AI 剧本分镜师
**Character Passport**

从剧本拆镜，到角色、服装、道具、场景的逐镜绑定。<br>
在点「生成」之前，先把下一镜怎么接说清楚。

<kbd>分镜工作台</kbd>　<kbd>生产资产库</kbd>　<kbd>连续性检查</kbd>　<kbd>提示词交接</kbd>

[V2 界面实拍](#v2-界面实拍) · [功能一览](#v2-功能一览) · [17 秒操作演示](./docs/media/ai-character-passport-v2-demo.mp4?raw=true) · [本地安装](#本地安装) · [旧版源码备份](https://github.com/yaohaoliang141-max/ai-character-passport/tree/legacy/v1)

</div>

> **当前版本：V2 已在 `main` 发布。** 下方为实拍界面与项目用法。原版源码保存在 [legacy/v1](https://github.com/yaohaoliang141-max/ai-character-passport/tree/legacy/v1)。

## V2 界面实拍

[![分镜工作台：左侧场次、中部分镜卡和右侧镜头详情](./docs/media/storyboard.jpg)](./docs/media/ai-character-passport-v2-demo.mp4?raw=true)

**分镜工作台 ·《门后的来信》**<br>
左边按场次切换，中间看镜头、时长和状态，右边直接编辑动作、台词与资产绑定。

**[▶ 播放／下载 17 秒实操演示（MP4）](./docs/media/ai-character-passport-v2-demo.mp4?raw=true)**<br>
真实操作录屏，带中文字幕。演示打开道具卡、定位工牌左右手冲突、沿用上镜状态，以及预览交给下游的提示词。

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>01 · 生产资产库</strong><br>
      <img src="./docs/media/asset-library.jpg" alt="生产资产库：人物、服装、道具、场景分类与复用计数" width="100%"><br>
      人物、服装、道具、场景分别建档，可按类别或关键词找资产。
    </td>
    <td width="50%" valign="top">
      <strong>02 · 道具资产详情</strong><br>
      <img src="./docs/media/asset-detail.jpg" alt="道具资产详情：固定设定、参考图、锁定与另存版本" width="100%"><br>
      参考图、固定设定、锁定和另存版本，集中在一张资产卡里。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>03 · 连续性检查</strong><br>
      <img src="./docs/media/continuity.jpg" alt="连续性面板：指出相邻镜头里工牌从右手变到了左手" width="100%"><br>
      看哪一镜换了手、换了资产版本，或漏了场景和参考图。
    </td>
    <td width="50%" valign="top">
      <strong>04 · 提示词交接</strong><br>
      <img src="./docs/media/prompt-handoff.jpg" alt="当前镜头的参考图顺序、提示词和一键复制按钮" width="100%"><br>
      按顺序列出参考图，连同动作、台词、声音与进出场状态一起交接。
    </td>
  </tr>
</table>

## V2 功能一览

| 模块 | 能做什么 |
| :--- | :--- |
| **项目与场次** | 设定项目名称和画幅；新建空项目或用内置样例开工；按场次组织镜头，自动计算镜头起止时间和场次总时长。 |
| **可编辑分镜台** | 新增、复制、前后调序或删除单镜；编辑时长、景别、运镜、动作、台词／旁白及声音；标记为草稿、待审或通过。 |
| **生产资产库** | 按人物、服装、道具、场景分类，支持搜索；记录固定设定，查看被几镜引用；每项可加最多 4 张 PNG、JPEG 或 WebP 参考图。 |
| **版本与复用** | 锁定已确认设定；另存新造型或新道具版本，不改原本已绑定的镜头。同镜同资产只保留一个版本、只绑定一个场景。 |
| **连续性检查** | 对比同场相邻镜头的入场／出场状态与资产版本，提示缺参考、缺场景和交接冲突；支持沿用上一镜状态，也允许标记有意跳切。 |
| **生成前交接** | 检查并复制当前镜头的中文提示词。包含画幅、时长、景别、运镜、台词、声音、进出场状态，以及参考图的上传顺序。 |
| **AI 拆镜入口** | 保留原版的剧本输入与参考视频本地抽帧，生成草稿后可导入当前场次做逐镜编辑。真实生成需自备兼容模型和 API Key。 |
| **保存与导出** | 在同一浏览器和站点恢复项目；导出和导入完整项目 JSON（含资产与参考图，不含 Key），或导出 CSV 分镜表给协作者。 |

### 一镜实际怎么用？

1. 在资产库给林岚存人物参考，给外套和工牌单独建档，再记录这一场的电梯厅设定。
2. 给第 02 镜绑定这些资产：她从门缝取下工牌，出场状态标成「右手持工牌」。
3. 第 03 镜误写了「左手持工牌」。点连续性提醒定位问题，沿用上镜状态后，打开提示词预览，再按顺序把参考图带到自己的生成工具。

**边界：** 连续性检查比较的是已填写的设定和版本，不识别生成后的视频画面，也不保证不串脸。工作台不会自动生成视频或替你在第三方平台提交。资产管理、分镜编辑、内置样例和导出无需模型 Key；真实 AI 拆镜会向所选模型服务发送用户提交的内容，不建议拿保密资料试用不熟悉的服务。

## 本地安装

当前 `main` 下载后就是 **V2 分镜制作台**。资产管理、手工分镜、连续性检查、内置样例和导出均不需要 API Key。需要 [Node.js LTS](https://nodejs.org/)（本版已在 Node.js 24 下验证）和 Git。

```bash
git clone https://github.com/yaohaoliang141-max/ai-character-passport.git
cd ai-character-passport
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3017
```

打开 [http://127.0.0.1:3017](http://127.0.0.1:3017)，默认显示《门后的来信》。点左侧项目名可新建空白项目，或用右上的「导出」菜单导入自己的 JSON 备份。

想以生产构建运行，可使用：

```bash
npm run build
npm start -- --hostname 127.0.0.1 --port 3017
```

Windows 用户构建完也可双击 [打开分镜工作台.cmd](./打开分镜工作台.cmd)。常用操作见 [V2 使用说明](./V2-使用说明.md)。

### 按需开启 AI 拆镜

1. 进入「AI 拆镜 → API 配置」，填入可信服务的 Base URL、API Key 和与你所选服务相符的模型名。默认支持 OpenAI、DeepSeek 和 OpenRouter；图像输入要求该模型支持视觉。
2. 粘贴剧本，或使用参考视频抽帧。需要人物设定时，从 V2 人物资产选择版本；上传过的第一张参考图会随此次请求发送。点「一键解析生成分镜」，检查草稿，再导入当前场次。
3. 第三方兼容服务由**运行应用的人**通过 `ACP_TRUSTED_MODEL_BASE_URL` 在服务端配置一个可信的 Base URL（配置后重启）。浏览器不能把任意地址设成服务端请求目标；Key 只留在当前页面会话，不写进项目备份。

本次发布验收用本机模拟模型验证了「上传 JPEG → 创建人物资产 → 剧本与参考图进入拆镜请求 → 返回三镜 → 导入、绑定和刷新恢复」。未使用外部付费模型，模型输出质量还需按你的剧本另行试跑。**这是本地制作工具，不是公共模型代理。**

<details>
<summary>代码结构</summary>

| 路径 | 用途 |
| :--- | :--- |
| `src/components/ProductionDesk.tsx` | 分镜工作台、资产库、审核和提示词交接。 |
| `src/utils/productionDesk.ts` | 项目格式、连续性规则、提示词与 CSV 导出。 |
| `src/app/api/generate-shots` | AI 拆镜请求处理、允许的模型地址和模型结果校验。 |
| `src/components/InputPanel.tsx` | 剧本输入、视频参考帧和人物选择。 |
| `public/desk` / `docs/media` | 内置演示图、实际页面截图和操作录屏。 |

</details>
