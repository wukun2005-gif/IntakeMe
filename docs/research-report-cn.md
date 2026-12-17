# IntakeMe 患者 intake 市场调研报告

范围：全篇：正文 0–14 + 附录 B–D；公开资料访问日期：2026年12月13日, Wu Kun

# 目录

# 0 一页纸结论

\[结论\] 有条件 Go：建议先投一个 8 周 Proof of Concept（POC，概念验证）和 6 个月最小闭环，主线为 P1（患者的·就诊前登记·身份与需求提交流程），即中型 ambulatory 集团、MSO、FQHC 的电话登记；P3（向 payer 提交核验与授权请求）与 P4（解析 payer 返回的覆盖与状态）作为通话内子任务，P7（结构化回写与异常队列）作为回写层，三者均不独立立项。记分卡加权分 3.30，仍落在 3.0–3.9 的「有条件投」区间；7.2 对该滩头客户的加权分为 4.15；不先做泛 patient intake 平台。

关键数字：5 窄口径 patient intake 2026 年约 21.1–26.0 亿美元；8 代表客户年化 gross value 为 369,264 美元，目标 ACV 为 105,000 美元。

停止条件：8 周 successful automation rate 低于 40%、eligibility first-pass response 低于 85%、关键错误率高于 2%，或无法获得可写 EHR/PM 接口。补充一条：若 P1 的 8 周 POC 无法证明「登记与核验动作确实发生在通话内」，则该方向不成立。

所以：这不是全面押注，而是用可证伪 POC 购买下一阶段决策信息。

# 1 执行摘要

结论：值得花小成本验证一个窄 wedge，不值得先按平台故事投入。

\[事实\] Bain（Bain & Company，全球战略咨询机构）/KLAS（KLAS Research，医疗 IT 行业研究机构）与 MGMA（Medical Group Management Association，美国医疗集团管理协会） 的公开证据共同指向 patient access、RCM 和电话异常处理是中型医疗集团的真实预算议题；8 已把客户价值拆成员工工时、可预防 denial、no-show、interpreter 和重复工作。

\[推断\] 单点 chatbot 不足以形成产品；最小可交付闭环必须同时处理患者对话、保险查询、异常转人工、审计和 write-back。

\[判断\] 先验证一个垂直 wedge，再决定是否扩展到 PA、fax、referral 或 payer member service；若 POC 不达标，应停止产品化投入。

所以：本报告回答的是“是否值得花小成本验证”，不是证明长期平台必然成立。

# 2 问题定义：美国门诊 registration / intake 到底是什么

## 2.1 范围与证据口径

结论：本报告的证据边界是美国门诊、公开资料与 E1–E3 三级。

\[事实\] 本报告以美国门诊场景为主，覆盖 primary care、专科诊所、ambulatory surgery center（ASC）与 telehealth；急诊和住院入院只用于说明流程顺序差异，不与门诊场景等深展开。

本报告只用公开资料，证据分 E1/E2/E3 三级，详见附录 B.1。

\[边界\] 本章只建立概念、流程和事实边界，不输出投资判断、产品优先级或推荐方向。正文中的超链接均于 2026年12月13日 访问。

所以：后续所有结论必须标明证据等级与访问日期，不能把未核验材料当成投资依据。

## 2.2 概念边界：同一套工作被不同机构用不同名称描述

结论：同一套工作在不同机构叫法不同，产品必须先映射本地术语。

表 2-1 回答：同一套工作在不同机构被怎样命名，边界差在哪里。

| 术语                 | 本报告采用的含义                                                                                             | 边界                                                                  |
|----------------------|--------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------|
| registration         | 建立或更新患者在机构中的行政记录，包括法定姓名、联系方式、地址、guarantor、保险、紧急联系人等。              | 不等同于临床病史采集；但实际表单常与临床字段放在同一 packet。         |
| check-in             | 患者到达后确认到场并进入就诊流程，可能在前台、kiosk、tablet、portal 或 SMS 链接中完成。                      | 不同机构把表单、保险卡拍照、copay、consent 都并入 check-in。          |
| intake               | 涵盖行政 registration 与临床 intake 的上位词，指患者在就诊前后向机构提供信息的过程。                         | 不是单一系统或单一岗位；可能横跨前台、MA、nurse、clinician 与 payer。 |
| clinical intake      | 采集 chief complaint、HPI、病史、用药、过敏、screeners、PRO、社会和家族史等。                                | 患者自填内容通常需要临床人员复核，不能自动视为最终临床事实。          |
| consent / compliance | 包括 consent to treat、informed consent、HIPAA NPP acknowledgment、financial policy、telehealth consent 等。 | NPP acknowledgment 不是一般意义上的治疗同意；不同文件的法律效力不同。 |

来源：<u>Day Primary Care 2026 packet（资料包）</u>；<u>Chambers Health 2026 packet</u>；<u>Mayo history form</u>；<u>HHS（U.S. Department of Health and Human Services，美国卫生与公众服务部）HIPAA</u>

所以：产品设计必须先映射机构本地术语，不能按名称差异重复建设或误判竞品。

## 2.3 美国门诊流程全景：行政核验与临床信息在多个节点交错

结论：门诊 intake 是跨预约、到院与 rooming 的多节点流程，不是一次性表单。

\[事实\] 公开资料显示，门诊流程通常不是“患者到院后一次性填完”。预约或转诊后，机构可能先进行 preregistration、保险 eligibility/benefits 核验和提醒；患者到达后完成身份、保险、同意、copay 等步骤；进入检查室后，MA 或 nurse 再完成 vitals、用药、过敏、HPI、screeners 等 rooming 工作。

<img src="assets/research-cn/media/image1.png" style="width:6.29861in;height:3.11984in" />

图 2-1 美国门诊 registration / intake 流程全景（依据公开资料整理）

\[事实\] AAFP（American Academy of Family Physicians，美国家庭医师学会）对 team-based care 的描述显示，MA、nurse 等临床支持人员可承担 agenda setting、preliminary history、medication review、record retrieval、EHR navigation 与 rooming 等任务；医生保留医学决策等核心职责。

来源：<u>CMS（Centers for Medicare & Medicaid Services，美国医疗保险和医疗补助服务中心）270/271</u>；<u>AAFP team-based care</u>；<u>AAFP expanded rooming</u>；<u>MGMA</u>

所以：只优化到院表单无法覆盖 preregistration、电话核验和 rooming 的交错成本。

## 2.4 表单为什么同时存在：一个 packet 服务多个下游目标

结论：一个 packet 同时服务身份、保险、临床、法律与质量五个下游目标。

表 2-2 回答：一个 packet 同时服务哪些下游目标，字段因此无法随意合并。

| 目标           | 典型字段或动作                                                                                       | 主要下游                                                   |
|----------------|------------------------------------------------------------------------------------------------------|------------------------------------------------------------|
| 身份与联系     | 法定姓名、preferred name、DOB、地址、电话、email、紧急联系人。                                       | 患者匹配、联系、检查/检验结果归属、安全识别。              |
| 保险与财务     | 保险卡、subscriber、member ID、group number、secondary insurance、COB、copay、financial policy。     | eligibility、benefits、claim、billing、患者自付金额预估。  |
| 临床安全       | 用药、过敏、既往病史、症状、vitals、screeners、HPI。                                                 | rooming、诊断、治疗、medication reconciliation、风险识别。 |
| 法律与隐私     | consent to treat、informed consent、NPP acknowledgment、release of information、telehealth consent。 | 治疗授权、信息共享、隐私合规、争议留痕。                   |
| 质量与照护协调 | race/ethnicity、preferred language、PRO、预防筛查、转诊、care gap。                                  | 质量项目、care coordination、随访、翻译和语言服务安排。    |

来源：<u>CMS 270/271</u>；<u>HHS HIPAA</u>；<u>HHS Model NPP</u>；<u>Day Primary Care 2026 packet</u>；<u>Chambers Health 2026 packet</u>

所以：表单产品必须按下游目标组织字段和签名，不能只追求把纸质表单原样线上化。

## 2.5 数据与系统流向：同一字段可能在 PM、EHR、clearinghouse 与 payer 之间流转

结论：同一字段会在 PM、EHR、clearinghouse 与 payer 之间多次流转。

表 2-3 回答：同一字段由谁录入、在哪些系统之间流转、最终用于什么。

| 数据类别                | 常见录入或确认者                           | 系统/机构                              | 下游用途                           |
|-------------------------|--------------------------------------------|----------------------------------------|------------------------------------|
| demographics            | 患者、前台、registration staff             | PM、EHR                                | 患者匹配、联系、记录归属。         |
| insurance / benefits    | 患者、前台、eligibility/billing specialist | PM、clearinghouse、payer 系统、270/271 | 核验覆盖、自付、claim 与 COB。     |
| medications / allergies | 患者、MA、nurse、clinician                 | EHR、e-prescribing 系统                | 用药复核、过敏警示、治疗决策。     |
| consent / NPP           | 患者或法定代表、前台、合规人员             | EHR、document management               | 治疗、信息共享、隐私和审计留痕。   |
| screeners / PRO         | 患者、MA、nurse                            | EHR、问卷工具                          | 临床风险分层、症状记录、质量项目。 |

来源：<u>CMS 270/271</u>；<u>AAFP team-based care</u>；<u>AAFP Notes 2.0</u>；<u>HHS HIPAA</u>

所以：自动化方案必须证明跨 PM、EHR、clearinghouse、payer 的字段流转和失败处理。

## 2.6 欧洲对照：保险和计费结构不同，不能把美国 registration 复杂度直接平移

结论：欧洲的公共支付结构使 registration 摩擦显著低于美国。

表 2-4 回答：欧洲三国的 registration 与保险结构差异，为什么不能直接平移。

| 地区        | 公开资料中的关键事实                                                                                                                              | 与美国门诊的口径差异                                                                                |
|-------------|---------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| England NHS | NHS 页面说明，每个人都可免费在 GP surgery 注册；在线表单约 15 分钟；通常只需姓名、DOB、地址等基本信息，不要求 ID、地址证明或移民身份。            | GP registration 不围绕商业保险 eligibility 和多 payer benefits 展开；个别情况下仍可能要求补充资料。 |
| Germany GKV | BMG 资料说明，患者可自由选择医生，就诊通常需出示 electronic medical data card（eGK）或其他保险证明；GKV 体系下门诊服务作为 in-kind benefit 提供。 | 诊所与 Kassenärztliche Vereinigung 等组织结算，患者通常不承担美国式前台多保险核验流程。             |
| France      | Ameli 资料说明，Carte Vitale 及其手机应用包含报销所需行政信息，不是支付卡，也不包含医疗信息；可支持电子报销和 tiers payant。                      | 保险报销仍有 mutuelle 等补充层，但前台不需要复制美国商业 payer 的完整 benefits 核验路径。           |

来源：<u>NHS GP registration</u>；<u>NHS England online registration</u>；<u>BMG Germany</u>；<u>BMG Germany payment</u>；<u>Ameli Carte Vitale</u>；<u>Ameli English pages</u>

所以：美国方案不能直接复制欧洲公共支付体系下的低摩擦流程。

## 2.7 急诊与住院对照：临床优先级改变 registration 的顺序

结论：急诊与住院的临床优先级会重排 registration 的顺序。

\[事实\] AHRQ（Agency for Healthcare Research and Quality，美国医疗保健研究与质量局）对急诊流程的资料显示，ED triage 的目标是根据病情、生命体征和资源需求排序，使高风险患者优先得到处理；急诊患者可能在行政 registration 完成前先接受评估或治疗。

\[事实\] MSD 与医院公开资料显示，住院 admission 的 registration 可在到院前或到达后完成，通常包括基本信息、保险、紧急联系人、consent、信息发布授权、付款责任、identification bracelet 等；病区护士随后完成 nursing admission documentation。

表 2-5 回答：急诊、住院与 ASC 的顺序特征，哪些门诊假设在这些场景失效。

| 场景     | 顺序特征                                                                         | 不可直接复用门诊假设的点                                    |
|----------|----------------------------------------------------------------------------------|-------------------------------------------------------------|
| 急诊     | triage、MSE 或抢救可先于完整行政 registration；ESI 等工具用于优先级排序。        | 患者可能无法预先填表；表单不能延误高风险评估。              |
| 住院入院 | preregistration、身份/保险/consent、腕带、护理入院评估、医生医嘱依次或并行发生。 | 信息覆盖时间更长，涉及病区、医嘱、家属/法定代表和持续护理。 |
| ASC/术前 | 术前资料、H&P、麻醉评估、用药和 consent 常提前收集。                             | 虽然属于门诊支付口径，但风险和合规要求更接近手术流程。      |

来源：<u>AHRQ ED flow</u>；<u>MSD hospital admission</u>；<u>NYP registration</u>；<u>Hays ASC</u>；<u>UCLA ASC</u>

所以：急诊和住院只能作为流程对照，不能用门诊 intake 假设覆盖临床优先级。

## 2.8 事实边界与待验证问题

结论：本报告能证明字段与流程存在，不能证明完成率、耗时与系统责任。

表 2-6 回答：本报告能证明什么、不能证明什么，缺口留给哪类验证。

| 边界/问题        | 本报告口径                                                         | 后续需要验证的内容                                                   |
|------------------|--------------------------------------------------------------------|----------------------------------------------------------------------|
| 公开表单的代表性 | 2026 年公开 packet 能证明字段和组合方式存在。                      | 不同规模、专科、地区机构的字段差异和实际完成率。                     |
| 时间数据         | 公开研究和行业资料可证明流程会产生等待与人员工作，但样本口径不同。 | 美国门诊各节点的实际耗时、排队时间、返工率和 staff-assisted 比例。   |
| 系统集成         | 公开资料可区分 PM、EHR、clearinghouse、payer 与 270/271。          | 具体字段是否结构化、是否只存为 PDF、是否需要人工转录。               |
| 语言服务         | 官方规则和研究确认 LEP 与语言服务是独立问题。                      | interpreter 预约、翻译表单、电话口译、家属代译及合规留痕的真实流程。 |

所以：后续应优先验证真实字段流向、系统责任和异常处理，而不是扩写概念定义。

# 3 四类问题拆解：行政、临床、间隔场景、同意合规

## 3.1 行政 registration：解决“这个人是谁、如何联系、谁付款”的问题

结论：行政 registration 的边界是身份、联系、付款与保险。

\[事实\] 行政 registration 的核心字段包括姓名、DOB（Date of Birth，出生日期）、地址、电话、email、紧急联系人、guarantor、保险信息、subscriber、member ID、group number、secondary insurance 与 financial policy。Day Primary Care 和 Chambers Health 的 2026 年公开 packet 均把这些字段放在首次就诊材料中。

\[推断\] 行政信息既服务患者匹配和联系，也服务 eligibility、benefits、COB、copay、claim 与后续 billing；因此它的责任通常横跨前台、patient access、billing/eligibility 和 practice manager，而不是单一临床岗位。

来源：<u>Day Primary Care 2026 packet</u>；<u>Chambers Health 2026 packet</u>；<u>CMS 270/271</u>；<u>NYP registration</u>

所以：行政 registration 的产品边界应锁定身份、联系、付款与保险，不扩展成临床诊断。

## 3.2 临床 intake：解决“为什么就诊、当前健康状况如何、有哪些风险”的问题

结论：临床 intake 的输出是待确认记录，不是医学判断。

\[事实\] 临床 intake 可包含 chief complaint、HPI、past medical history、手术和住院史、current medications、allergies、family history、social history、ROS、screeners、PRO、vitals 与预防信息。Mayo Clinic Health System 的 primary care history form 覆盖病史、用药、补充剂、家族史、社会史和多系统症状。

\[边界\] 患者自填或问卷答案是临床记录的输入，不替代 clinician 的病史确认、体格检查和医学决策。AAFP expanded rooming 资料也把 medication reconciliation、preliminary HPI、screening 和资料更新放在团队流程中。

来源：<u>Mayo history form</u>；<u>AAFP expanded rooming</u>；<u>AAFP team-based care</u>

所以：临床信息采集只能输出经确认的记录和风险提示，最终医学判断必须保留给 clinician。

## 3.3 分次/按就诊节点采集 intake：同一患者在不同时间点需要不同粒度的信息

结论：同一患者在不同时间点需要的粒度不同，重复采集是主要摩擦。

表 3-1 回答：五类就诊场景各自采集什么、在什么时机采集。

| 场景                   | 信息采集重点                                                         | 时机/频率特征                                          |
|------------------------|----------------------------------------------------------------------|--------------------------------------------------------|
| new patient            | 行政资料、完整病史、用药、过敏、consent、隐私和财务政策。            | 首次建立记录，字段最多；常以 packet 形式出现。         |
| established patient    | 确认资料是否变化、更新用药/过敏、本次就诊原因、care gap。            | 频率高但通常不应重复完整新患者 packet。                |
| same-day / urgent care | 聚焦本次急性症状、相关病史、用药、过敏、生命体征和安全风险。         | 准备时间短，常需要 staff-assisted 或并行处理。         |
| telehealth             | 身份、联系方式、telehealth consent、技术条件、症状、隐私和就诊环境。 | 多在远程完成，物理检查受限，联系方式和应急地址更重要。 |
| ASC / pre-op           | H&P、麻醉评估、用药、过敏、手术/麻醉 consent、术前指示和接送安排。   | 通常提前收集，并在手术日再次确认。                     |

来源：<u>Hays ASC</u>；<u>UCLA ASC</u>；<u>Day Primary Care 2026 packet</u>；<u>Chambers Health 2026 packet</u>；<u>AAFP expanded rooming</u>

所以：问卷和 agent 必须按场景触发不同粒度，避免向患者重复采集或在错误时机索要信息。

## 3.4 同意与合规：多个签名对应不同法律和运营目的

结论：每份签名对应独立的法律或运营目的，不能合并成一个勾选。

表 3-2 回答：每份同意文件对应哪一个法律或运营目的。

| 文件/字段                                 | 作用                                                       | 边界                                                          |
|-------------------------------------------|------------------------------------------------------------|---------------------------------------------------------------|
| consent to treat                          | 患者同意机构进行评估和常规治疗。                           | 具体手术、麻醉或高风险操作通常需要单独 informed consent。     |
| informed consent                          | clinician 说明拟议操作、风险、收益、替代方案等后取得同意。 | 不是单纯前台行政签名；内容与具体临床操作相关。                |
| HIPAA NPP acknowledgment                  | 确认患者收到 Notice of Privacy Practices。                 | NPP 告知隐私实践，不等同于 consent to treat。                 |
| assignment of benefits / financial policy | 授权保险付款给机构，并明确患者自付、billing 和财务责任。   | 保险核验不保证 claim 一定支付。                               |
| telehealth consent                        | 确认远程医疗的方式、隐私、技术限制、权利和应急安排。       | 具体要求受州、payer 和机构政策影响。                          |
| language access                           | 识别 preferred language、interpreter 需要和翻译材料。      | LEP 患者的沟通质量与一般临床 consent 相互关联但不是同一文件。 |

来源：<u>HHS HIPAA</u>；<u>HHS Model NPP</u>；<u>HHS Section 1557</u>；<u>HHS LEP</u>；<u>eCFR patient rights</u>

所以：每个签名都要映射到独立法律或运营目的，不能把所有 consent 合并成一个通用勾选。

## 3.5 同口径比较：四类问题的内容、时机、频率和下游不同

结论：四类问题在内容、时机、频率与下游上不可互换。

表 3-3 回答：四类问题在内容、时机、频率与下游上的差异。

| 类别                       | 主要内容                                                          | 时机                                             | 频率                             | 主要下游                                         | 常见责任方                      |
|----------------------------|-------------------------------------------------------------------|--------------------------------------------------|----------------------------------|--------------------------------------------------|---------------------------------|
| 行政 registration          | 身份、地址、联系、guarantor、保险、紧急联系人。                   | 预约后、到院前或到达时。                         | 新患者首次建立；资料变化时更新。 | PM、billing、eligibility、患者匹配。             | 前台、patient access、billing。 |
| 临床 intake                | 病史、HPI、用药、过敏、ROS、screeners、PRO、vitals。              | 到院前、候诊或 rooming。                         | 新患者较完整；每次按场景更新。   | EHR、临床决策、护理和风险识别。                  | MA、nurse、clinician。          |
| 分次/按就诊节点采集 intake | 按 telehealth、same-day、ASC、专科等场景采集相关信息。            | 围绕具体事件，可能多次发生。                     | 随就诊类型和照护事件变化。       | 场景化工作流、术前/远程流程、care coordination。 | 跨岗位团队。                    |
| 同意与合规                 | 治疗同意、informed consent、NPP、财务授权、telehealth、语言服务。 | 治疗或信息共享前；部分文件只需一次或按规则更新。 | 取决于文件类型和事件。           | 审计、隐私、法律、billing、临床授权。            | 合规、前台、clinician、nurse。  |

来源：<u>Day Primary Care 2026 packet</u>；<u>Mayo history form</u>；<u>CMS 270/271</u>；<u>HHS HIPAA</u>；<u>AAFP team-based care</u>

所以：后续方案评估必须分别衡量行政、临床、间隔和合规流程，不能用单一表单指标替代。

## 3.6 摩擦类型穷举

来源：<u>AAFP Notes 2.0</u>；<u>AAFP expanded rooming</u>；<u>Day Primary Care 2026 packet</u>；<u>Chambers Health 2026 packet</u>；<u>AHRQ ED flow</u>

表 3-4 回答：患者侧与员工侧的九种摩擦。

|        |                         |                                                                                                     |                                          |
|--------|-------------------------|-----------------------------------------------------------------------------------------------------|------------------------------------------|
| 侧别   | 独立摩擦类型            | 公开证据                                                                                            | 边界                                     |
| 患者侧 | 认知与长表单负担        | 新患者 packet 同时覆盖行政、病史、用药、隐私、财务；长表单和多系统问题增加认知负担。                | 可证明字段范围广；不能直接推出完成时长。 |
| 患者侧 | 时机与渠道错配          | same-day、ASC、telehealth、ED 的准备时间和可接受渠道不同。                                          | 支持场景差异；不能用单一到院表单。       |
| 患者侧 | portal 注册与认证障碍   | MyChart 研究中 nonusers 报告 registration difficulties、two-factor authentication、技术失败和放弃。 | 证明 portal 本身会制造入口摩擦。         |
| 患者侧 | 健康素养与 LEP 理解困难 | AAP 指出低健康素养和 LEP 与表单填写不准、错过预约、沟通困难相关。                                   | 支持多语言和白话解释必要性。             |
| 患者侧 | 预约放弃/no-show        | Frontiers 研究显示 SMS reminders 与 no-show 风险下降相关；不同渠道效果有差异。                      | 提醒不是单纯体验功能，影响空位利用。     |
| 员工侧 | 电话量与接通压力        | MGMA：59% 报告每个工作日 301+ inbound calls，36% 高峰时至少 11% 未接或转语音邮件。                  | 证明集中电话入口存在规模压力。           |
| 员工侧 | eligibility/PA 异常返工 | MGMA：46% 认为 eligibility/PA 是最耗时电话工作；Bain 显示 RCM 仍是高优先级。                        | 证明异常处理比普通问答更耗人力。         |
| 员工侧 | 重复录入与回写断裂      | EHR usability scoping review 记录重复数据输入、workaround、任务切换和文档负担。                     | 支持系统割裂导致重复工作。               |
| 员工侧 | fax/文档路由            | MGMA：64% 表示 fax 平台未与 EHR/PM 集成，40% 认为 fax workflow 低效。                               | 证明文档入口仍有手工摩擦。               |

所以：最接近付费问题的是电话接通、eligibility/PA 异常和文档路由。

## 3.7 待验证问题

结论：四个关键问题靠公开资料无法回答，必须靠客户数据。

表 3-5 回答：哪些问题靠公开资料回答不了，为什么。

| 问题                                            | 为什么不能直接回答                                          |
|-------------------------------------------------|-------------------------------------------------------------|
| 哪些字段在不同专科中重复出现且可复用？          | 公开 packet 数量有限，且无法看到 EHR 字段映射和实际数据流。 |
| 患者未完成或错误填写的比例是多少？              | 公开资料通常不提供表单级 completion、error、rework 数据。   |
| 哪些 consent 只需一次，哪些必须按事件重新取得？ | 答案受州法、机构政策、payer、telehealth 和具体操作影响。    |
| 结构化数据与 PDF/扫描件各占多少？               | 公开页面无法确认机构内部系统存储方式。                      |

所以：这些问题应进入后续客户访谈和 POC 设计，未验证前不得写成确定需求。

# 4 Persona 与 Scenario 全景：谁在什么时间、通过什么渠道提供信息

## 4.1 Persona 总览

结论：Persona 不等于 buyer，十三个角色关心不同指标。

\[事实\] Persona 不等于 buyer。本报告区分患者及照护者、前台和呼叫中心、临床团队、运营/财务/合规/IT 以及外部机构；采购权重只描述该角色通常关心的指标，后续需验证实际决策链。

表 4-1 回答：十三类角色各自关心什么指标、痛点与系统关注点。

| Persona                          | 典型 KPI                                               | 主要痛点                                         | 采购/系统关注点                                 | 证据口径                     |
|----------------------------------|--------------------------------------------------------|--------------------------------------------------|-------------------------------------------------|------------------------------|
| new patient                      | 能否按时完成 registration、理解问题、按约就诊。        | 字段多、术语陌生、保险/财务文件复杂、隐私顾虑。  | 清晰流程、可远程完成、人工辅助、语言支持。      | 公开 packet 与患者门户研究。 |
| established patient              | 更新资料耗时、本次就诊准备、等待时间。                 | 重复回答相同问题、联系方式/保险变化未同步。      | 资料预填、变更确认、少重复录入。                | AAFP 与公开表单。            |
| caregiver / legal representative | 能否合法代为提供信息、确认 consent、协调照护。         | 授权关系、未成年人或无行为能力者流程复杂。       | 身份/授权文件、签名、权限边界。                 | Chambers、NYP、eCFR。        |
| LEP patient                      | 能否通过 preferred language 理解问题和 consent。       | 英语表单、术语、口译安排、家属代译的不确定性。   | 翻译表单、interpreter、多语言沟通、留痕。       | HHS、JABFM、PMC。            |
| front desk registrar             | check-in 时长、资料完整率、队列、保险卡/ID 核验。      | 电话和到院高峰、纸质表单、缺漏项、人工录入。     | 自动校验、资料完整性、PM 集成、人工辅助通道。   | MGMA、NYP、AAFP。            |
| scheduler / contact center agent | 预约准确率、preregistration 完成、来电等待、提醒。     | 重复询问、患者找不到入口、电话量大、语言障碍。   | 预约/提醒、SMS/portal、脚本和信息同步。         | MGMA、NHS England。          |
| medical assistant                | rooming 效率、vitals、用药/过敏复核、screeners。       | 患者资料缺失、表单与 EHR 模板不匹配、时间不足。  | 问卷结构化、预填、EHR 工作流、任务清单。        | AAFP。                       |
| registered nurse / triage nurse  | 风险识别、triage 准确性、护理评估、响应时间。          | 高风险患者、信息不完整、急诊拥挤、重复评估。     | 临床规则、警示、handoff、护理记录。             | AHRQ、AAFP。                 |
| clinician                        | 病史质量、诊疗安全、visit duration、文档负担。         | note bloat、重复信息、患者自填准确性、EHR 点击。 | 可信摘要、可追溯来源、可编辑、临床决策支持。    | AAFP、eCFR。                 |
| practice manager                 | 排班、throughput、staff workload、患者等待、运营成本。 | 前台/MA 工作负荷、返工、no-show、流程不一致。    | 跨角色 dashboard、PM/EHR 协同、例外处理。       | MGMA、AAFP。                 |
| billing / eligibility specialist | eligibility、benefits、COB、claim 拒收、自付预估。     | payer 规则差异、270/271 信息不足、授权缺失。     | clearinghouse、payer 连接、保险字段、财务规则。 | CMS、NYP。                   |
| compliance / privacy officer     | HIPAA、NPP、consent、语言服务、审计记录。              | 表单版本、授权边界、隐私事件、合规证据不完整。   | 审计、权限、版本管理、政策一致性。              | HHS、eCFR。                  |
| IT administrator                 | 系统可用性、权限、集成、安全、数据质量。               | PM/EHR/问卷工具割裂、供应商多、维护复杂。        | API、身份认证、日志、互操作、部署模式。         | 公开系统资料。               |
| payer / HIE / lab / pharmacy     | 患者身份、保险覆盖、转诊、检验/处方信息匹配。          | 身份不一致、资料缺失、接口口径不同。             | 标准交易、HL7/接口、患者匹配、安全交换。        | CMS、PLOS、HIPAA。           |

来源：<u>Day Primary Care 2026 packet</u>；<u>Chambers Health 2026 packet</u>；<u>HHS Section 1557</u>；<u>JABFM 2025 portal study</u>；<u>MGMA</u>；<u>AAFP team-based care</u>；<u>AHRQ ED flow</u>；<u>CMS 270/271</u>

所以：方案必须同时服务患者、前台、临床、billing 与合规角色，不能只优化单一患者界面。

## 4.2 Scenario 总览：不同场景改变“谁填写、在哪里填、何时填”

结论：场景决定谁填写、在哪里填、何时填。

表 4-2 回答：七类场景下谁填写、走什么渠道、缺失信息会造成什么后果。

| Scenario                    | 时间点                                      | 渠道                                           | 谁填写/确认                                        | 关键信息                                                       | 信息缺失时的影响                                     |
|-----------------------------|---------------------------------------------|------------------------------------------------|----------------------------------------------------|----------------------------------------------------------------|------------------------------------------------------|
| new patient outpatient      | 预约后至首次就诊前，或到达时。              | portal、SMS 链接、纸质 PDF、前台、tablet。     | 患者；前台/MA 复核。                               | demographics、保险、病史、用药、过敏、NPP、consent。           | 到院等待、补录、保险/临床资料不完整。                |
| established patient visit   | 复诊前、到达时或 rooming。                  | portal、SMS、前台、检查室。                    | 患者确认变更；MA/nurse 更新。                      | 资料变化、本次原因、用药/过敏、care gap。                      | 重复询问、错误用药或过期信息。                       |
| same-day urgent visit       | 当日预约、到达前后。                        | 电话、前台、tablet、staff-assisted。           | 患者、前台、nurse/MA。                             | 急性症状、相关病史、过敏、用药、vitals。                       | triage 和 rooming 延迟，可能需要并行补录。           |
| telehealth                  | 远程预约后、连接前及远程就诊中。            | video platform、portal、SMS、电话。            | 患者、clinician、support staff。                   | 身份、联系方式、应急地址、telehealth consent、症状、技术条件。 | 连接失败、身份/应急信息不足、consent 或合规缺口。    |
| ASC / pre-op                | 术前数日、术前电话、手术日。                | 专用表单、portal、电话、前台、术前评估区。     | 患者、nurse、anesthesia clinician、surgeon。       | H&P、用药、过敏、麻醉/手术 consent、NPO、接送安排。            | 手术延迟、取消或需再次评估。                         |
| ED（对照）                  | 到达时或抢救前后。                          | triage、床边、kiosk/移动表单、registration。   | nurse、clinician、registration staff、患者/家属。  | triage、MSE、vitals、症状、身份/保险可后补。                   | 行政资料不能阻碍高风险评估。                         |
| inpatient admission（对照） | 入院前、急诊转住院或到达 admitting office。 | preregistration、admitting office、病区、EHR。 | 患者/法定代表、admitting staff、nurse、clinician。 | 身份、保险、consent、腕带、护理评估、病史、医嘱。              | 影响病区接收、医嘱、身份识别、billing 和照护连续性。 |

来源：<u>Hays ASC</u>；<u>UCLA ASC</u>；<u>NYP registration</u>；<u>AHRQ ED flow</u>；<u>MSD hospital admission</u>；<u>Day Primary Care 2026 packet</u>

所以：产品流程需按场景配置填写责任、渠道和时机，而不是固定一套全员表单。

## 4.3 时间点与渠道矩阵

结论：七个时间点跨电话、portal、SMS、kiosk 与纸质渠道。

表 4-3 回答：七个时间点各自发生什么动作、走哪些渠道、涉及哪些角色。

| 时间点          | 常见动作                                                       | 渠道                                      | 涉及角色                                 |
|-----------------|----------------------------------------------------------------|-------------------------------------------|------------------------------------------|
| 预约/转诊时     | 记录基本身份、就诊原因、时间、referral。                       | 电话、在线预约、EHR/PM、Doctolib 类平台。 | scheduler、patient、referring provider。 |
| preregistration | 补充 demographics、保险卡、guarantor、联系方式、基础 consent。 | portal、SMS、电话、PDF、邮件/传真。       | registration、contact center、patient。  |
| 到院前          | 完成问卷、上传保险/ID、确认预约、提醒和术前/远程指示。         | SMS link、patient portal、email、电话。   | patient、MA、nurse、billing。            |
| 到达 check-in   | 确认到场、核验 ID/保险、copay、缺失表单、签名。                | 前台、kiosk、tablet、mobile link。        | front desk、patient、caregiver。         |
| 候诊/rooming    | vitals、HPI、用药、过敏、screeners、护理评估。                 | EHR、tablet、纸质表、检查室工作流。       | MA、nurse、patient。                     |
| clinician 接诊  | 复核病史、确认问题、检查、诊断和治疗。                         | EHR、患者沟通、临床工具。                 | clinician、patient、team。               |
| checkout/诊后   | 预约随访、补充资料、claim、billing、结果通知。                 | 前台、portal、SMS、billing 系统。         | front desk、billing、patient。           |

来源：<u>MGMA</u>；<u>AAFP team-based care</u>；<u>CMS 270/271</u>；<u>Doctolib</u>

所以：跨渠道统一患者上下文是必要能力，否则电话、短信、portal 和 kiosk 会制造重复工作。

## 4.4 语言可及性：LEP 是贯穿 Persona、Scenario 和 consent 的独立维度

结论：LEP 是贯穿 persona、scenario 与 consent 的独立维度。

\[事实\] HHS 资料显示，Section 1557 禁止基于种族、肤色、原国籍等理由的歧视；HHS 对 LEP 的说明强调 meaningful access 和语言协助。HHS 同时发布语言协助相关政策与指导。

\[事实\] JABFM 2025 年对 safety-net family medicine 患者的研究显示，Spanish speaker 中 59% 从未使用 portal，高于 English speaker 的 42%。PMC 2025 年 bilingual patient population 研究也把语言困难、隐私、偏好人与人沟通和技术障碍列为 portal adoption 的障碍。

\[边界\] 这些研究样本来自特定 safety-net 或 bilingual 人群，不能直接推出所有美国门诊患者比例；但足以说明仅把表单搬到 portal 并不自动消除语言、数字素养和人工协助问题。

来源：<u>HHS Section 1557</u>；<u>HHS LEP</u>；<u>JABFM 2025 portal study</u>；<u>PMC bilingual portal study</u>

所以：语言可及性必须作为独立需求纳入 consent、口译和审计，不能事后靠家属翻译补救。

# 5 市场结构与规模：先区分 digital front door 与 patient intake software

## 5.1 结论：公开市场规模不能用一个数字概括

结论：宽口径与窄口径相差一个数量级，引用必须声明口径。

\[事实\] 不同报告对“digital front door”和“patient intake software”的边界定义不同。宽口径包含 scheduling、messaging、patient portal、telehealth、analytics 和 payments；窄口径只覆盖 registration、check-in、forms、eligibility、consent 和 EHR write-back。把宽口径市场规模直接等同于 patient intake 软件市场，会放大可获取市场。

表 5-1 回答：宽口径与窄口径的市场规模差多少，差异来自哪些模块。

|                                |                                      |                                        |                    |                                                   |                                   |
|--------------------------------|--------------------------------------|----------------------------------------|--------------------|---------------------------------------------------|-----------------------------------|
| 口径                           | 来源                                 | 基准年/规模                            | 预测年/规模        | CAGR（Compound Annual Growth Rate，复合年增长率） | 证据口径                          |
| 宽口径 digital front door      | Mordor Intelligence                  | 2026：347.2 亿美元；2027：411.3 亿美元 | 2032：959.4 亿美元 | 18.46%（2027–2032）                               | E2；第三方预测，定义较宽          |
| 宽口径 digital front door      | Research and Markets / GlobeNewswire | 2026：258 亿美元                       | 2036：1,365 亿美元 | 16.5%                                             | E2；新闻稿未披露完整模型          |
| 窄口径 patient intake software | Straits Research                     | 2025：19.5 亿美元；2026：22.3 亿美元   | 2034：64.4 亿美元  | 14.2%                                             | E2；聚焦 intake 软件              |
| 窄口径 patient intake software | Verified Market Reports              | 2026：21.1 亿美元                      | 2034：101 亿美元   | 16.3%                                             | E2；预测差异来自纳入范围          |
| 窄口径 patient intake software | Research Nester                      | 2025：23 亿美元；2026：26 亿美元       | 2035：88 亿美元    | 14.5%                                             | E2；口径与 Straits 接近但基数不同 |

\[推断\] 2026 年窄口径 patient intake 软件的公开估算集中在约 21–26 亿美元区间，而不是宽口径 digital front door 的 258–347 亿美元。该区间只能作为市场背景，不能直接推出 Talkdesk 可获得收入。

所以：引用市场规模时必须同时声明口径，后续收入测算只能使用窄口径并结合客户模型。

## 5.2 市场边界：intake 是多个预算池的交集，不是独立封闭品类

结论：intake 是 patient access、RCM、contact center 与 IT 四个预算池的交集。

表 5-2 回答：intake 的四个模块分别落在哪个预算池。

|                             |                                                                       |                                                |                                                                          |
|-----------------------------|-----------------------------------------------------------------------|------------------------------------------------|--------------------------------------------------------------------------|
| 模块                        | 通常包含                                                              | 相邻预算池                                     | 公开证据边界                                                             |
| Patient access              | scheduling、reminders、call routing、waitlist、patient communications | CCaaS、patient engagement、contact center      | Bain/KLAS 与 MGMA 均将 patient access 列为高优先级，但未给出统一软件预算 |
| Administrative registration | identity、demographics、insurance、guarantor、consent、check-in       | PM、RCM、eligibility API                       | 2.3 节已确认这些动作发生在 preregistration 与 check-in 节点              |
| Clinical intake             | HPI、PMH、ROS、medications、allergies、screeners、PRO                 | EHR、specialty workflow、ambient documentation | 3.2 节确认其消费者主要是 MA、nurse、clinician                            |
| Payments / affordability    | copay、VOB、payment plan、patient payment                             | RCM、payment processor、clearinghouse          | Phreesia 等厂商将其作为平台扩展模块，不能全部计入 intake 收入            |

所以：Go-to-market 不能按单一软件品类找预算，应识别 patient access、RCM、contact center 与 IT 的共同承担者。

## 5.3 采购优先级与预算归属

结论：patient access 与 RCM 都在高优先级，但没有统一的 intake 软件预算。

\[事实\] Bain/KLAS 2026 调研 覆盖 303 名美国 healthcare executives：约 95% 的 providers 与 payers 将 software/digital technology 列入前五大战略优先级；ambulatory providers 将 patient access and engagement 列为最高优先级；64% ambulatory providers 将 RCM 列为 top-three。

\[事实\] BDO 2026 调研 覆盖 181 名 senior healthcare executives：76% 的机构提高 digital transformation 预算；47% 将 change management and governance 视为主要障碍。

\[事实\] MGMA 2026 AI agent 报告 中，93% 的医疗集团将 HIPAA security and controls 列入前四大评估标准，91% 列入 EHR/PM integration，84% 列入 transparent ROI and cost；55% 的机构正在采购、评估、试点或已实施 AI agent。

\[推断\] Patient intake 的预算可能同时来自 patient access、RCM、contact center 与 IT 软件科目。公开资料没有提供统一的“intake 软件预算占比”，因此后续商业价值章节必须按具体客户的预算科目核算，不能用总市场规模替代。

所以：销售材料应绑定具体预算科目和负责人，不能用“市场很大”替代客户内部 ROI。

## 5.4 合规门槛

结论：HIPAA、Section 1557、information blocking 与 CDS 边界共同构成准入门槛。

\[事实\] HIPAA Privacy/Security Rule 规定 PHI（Protected Health Information，受保护健康信息）的使用、披露、安全保护与业务伙伴责任；行政 registration 与临床 intake 均可能处理 PHI。

\[事实\] HHS Section 1557 与 Title VI 要求接受联邦财政资助的机构不得基于原国籍等因素歧视，LEP 语言服务是客户采购时的独立风险项。

\[事实\] ONC/Cures Act information blocking 规则影响 EHI（Electronic Health Information，电子健康信息）的访问、交换和使用；2026 年 Federal Register 规则调整认证项目与部分认证标准，但 information blocking 规制并未消失。

\[事实\] FDA 2025 CDS final guidance 重申：非器械 CDS 通常需要让 HCP（Healthcare Professional，医疗专业人员）能独立审查建议依据；时间敏感、依据不透明或 HCP 无法独立审查的功能更可能落入医疗器械监管。

\[事实\] 2.3 节显示 eligibility/benefits 不是到院后单点动作，而是在 preregistration、check-in 与 rooming 前后交错；这解释了为什么 intake 软件与 RCM、clearinghouse 预算存在交集。

\[事实\] 3.1 与 3.2 节将行政 registration 和临床 intake 的责任方、下游消费者分开；这要求市场规模也按行政、临床和相邻平台分别核算。

\[事实\] 3.6 节把摩擦分为长度、时机、使用方式三类；仅用“患者不喜欢长表单”无法判断应该采购表单工具、语音 agent 还是 EHR 集成。

所以：合规设计需前置评估隐私、交易和医疗器械边界，不能等产品开发后再补审计。

# 6 竞争格局与定位矩阵：六组玩家占据不同层级

## 6.1 玩家分组

结论：六组玩家分层站位，不能用同一张表比较。

表 6-1 回答：六组玩家各自站在哪一层，买方与能力边界有何不同。

|                                     |                                                           |                                                 |                                                                  |                                                                 |
|-------------------------------------|-----------------------------------------------------------|-------------------------------------------------|------------------------------------------------------------------|-----------------------------------------------------------------|
| 组别                                | 代表玩家                                                  | 主要买方                                        | 公开资料中的优势位置                                             | 主要边界                                                        |
| Patient intake / digital front door | Phreesia、Clearwave、Luma、Artera、Klara                  | ambulatory group、health system、FQHC           | check-in、registration、messaging、scheduling、payments、consent | 多数从表单/消息/前台切入，企业级电话基础设施并非共同起点        |
| AI 病史采集                         | Notable、Getperspective.ai、Yosi                          | specialty practice、health system               | mobile intake、medical history、EHR-integrated workflow          | 公开客户规模和部署深度差异较大                                  |
| Ambient documentation               | Abridge、Nuance DAX、Suki                                 | clinician、health system、medical group         | 诊室对话转写、note 生成、医生文档减负                            | 主要发生在就诊中/就诊后，不解决电话 registration                |
| EHR 自带问卷                        | Epic MyChart、Oracle Health                               | EHR 客户                                        | 原生 EHR 数据结构、患者门户、问卷与 eCheck-in                    | 跨 EHR、跨系统 contact center 与非 Epic 客户受到限制            |
| Contact center                      | Talkdesk、Five9、Genesys、NICE                            | centralized access center、payer、health system | voice、IVR、routing、agent desktop、QA、workforce management     | 结构化 intake、eligibility 交易和 EHR write-back 需要集成或伙伴 |
| 保险核验基础设施                    | Availity、Waystar、Optum/Change、Stedi、pVerify、Eligible | provider、clearinghouse、RCM vendor、developer  | 270/271、clearinghouse network、API、claim/denial workflow       | 拥有交易层但不拥有患者对话入口                                  |

所以：竞品分析必须按层级比较，不能把不同品类玩家直接当成同质化对手。

标注：表 6-1 点名的 23 家已与 6.2 对账——23 家全部可评（补入 Five9、Genesys、NICE、Yosi、Klara、Getperspective.ai、Suki、pVerify、Eligible、Stedi、Oracle Health、Optum/Change、Nuance DAX），无未建账。

## 6.2 定位矩阵

结论：按买方口径重做后，Talkdesk 落在 contact center 类中位（X=2、Y=3）；23 家可评厂商中 X≥3 有 10 家、Y≥4 有 15 家，Talkdesk 两项都不领先，Y=3 与另外 7 家并列全场最低档。

<img src="assets/research-cn/media/image2.png" style="width:6.5in;height:4.15493in" />

**图 6-1 患者 intake 厂商定位矩阵**

表 6-2 回答：X 轴六个环节、Y 轴深度与置信度标记各按什么标准判定。

|                        |          |                                                                       |
|------------------------|----------|-----------------------------------------------------------------------|
| **评分维度**           | **计分** | **判定标准**                                                          |
| X · S1 登记/预注册     | 1        | 公开资料显示可完成身份核验、人口学与联系信息采集（含电话/消息渠道）。 |
| X · S2 保险核验        | 1        | 可查询 eligibility/benefits，或发起 270/271 等价交易。                |
| X · S3 到达/check-in   | 1        | 覆盖到院确认、kiosk、eCheck-in 或前台核验。                           |
| X · S4 同意与签名      | 1        | 覆盖 consent、e-signature 或知情同意采集。                            |
| X · S5 支付/自付       | 1        | 覆盖 copay 估算、收款或 payment plan。                                |
| X · S6 临床病史/分诊   | 1        | 覆盖就诊原因、病史、screening 或分诊问卷。                            |
| Y · 闭环深度（1–5 级） | 1–5      | 取公开证据能达到的最高一级，锚点见表 6-3；不与 X 轴重复计分。         |
| 置信度标记（不计分）   | 不计分   | 实心＝主依据为 E1/E2；空心＝仅 E3。证据等级不进入 X/Y。               |

**轴锚点与判定标准**

表 6-3 回答：X 轴与 Y 轴在低档、中档、高档上的锚点定义。

|                             |                                                          |                                                       |                                                     |
|-----------------------------|----------------------------------------------------------|-------------------------------------------------------|-----------------------------------------------------|
| **轴**                      | **低档锚点**                                             | **中档锚点**                                          | **高档锚点**                                        |
| X：Intake 环节覆盖数（0–6） | 0 个：不覆盖任何 intake 环节，只做诊室内记录或后台交易。 | 3 个：六个环节中覆盖三项，且每项都有公开材料。        | 6 个：六个环节全部有公开证据。                      |
| Y：结构化闭环深度（1–5 级） | 1 级：只输出结果，需人工转抄。                           | 3 级：可调用 API 并写回部分字段，异常仍需跨系统处理。 | 5 级：EHR/PM/RCM 原生或深度嵌入，含审计与异常队列。 |

**厂商打分与依据**

表 6-4 回答：二十三家可评厂商的环节覆盖、X/Y 得分、主入口与证据等级。

|                   |                       |       |       |             |                                                                                                                                                                                          |
|-------------------|-----------------------|-------|-------|-------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **厂商**          | **覆盖环节（S1–S6）** | **X** | **Y** | **主入口**  | **证据等级与依据**                                                                                                                                                                       |
| Talkdesk          | S1、S2                | 2     | 3     | 语音原生    | E3（B28–B32，5 条）：AI agent 可做患者识别、查 benefits/PA 与预约；EHR 仅称「可集成」，未见字段级回写与审计。                                                                            |
| Five9             | S1、S2                | 2     | 4     | 语音原生    | E3（B49）：身份核验跨转接保留、核验步骤写回可审计、Epic Fusion（Epic Toolbox）原生集成；客户 AdventHealth（51 家医院）。                                                                 |
| NICE              | S1、S2、S5            | 3     | 4     | 语音原生    | E3（B50/B53）：CXone 覆盖 scheduling、registration、referrals、eligibility 与 billing，200+ 集成含 Epic。                                                                                |
| Phreesia          | S1–S5                 | 5     | 4     | 表单/自助   | E1（B20 10-K）+E3（B44/B45）：check-in、registration、payments、consent 已规模化；VoiceAI 称含 chart write-back。                                                                        |
| Clearwave         | S1、S2、S3、S5        | 4     | 4     | 表单/kiosk  | E3（B24/B47）：kiosk、digital registration、eligibility、payments 与 Voice Agent；回写为厂商口径。                                                                                       |
| Luma              | S1、S2、S3、S5        | 4     | 4     | 消息为主    | E3（B22）：EHR 双向集成、scheduling、intake、eligibility、payments、Queue Manager。                                                                                                      |
| Artera            | S1、S4                | 2     | 4     | 消息/语音   | E3（B23/B46）：Intake Hub、复杂表单、consent、EHR write-back；eligibility 与支付未见公开条目。                                                                                           |
| Notable           | S1、S2、S5            | 3     | 4     | 工作流/表单 | E3（B25）：intake 与 registration 自动化、RTE 核验、copay 估算与收取、Voice AI Agent。                                                                                                   |
| Yosi              | S1、S3、S4、S5、S6    | 5     | 4     | 表单/短信   | E3（B64/B52）：官网列 pre-arrival intake 与 check-in、自预约、双向短信、on-demand 同意书与筛查问卷、诊前诊后收款，并称实时双向 EMR 集成；保险核验官网未列（仅 B52 媒体口径，保守不计）。 |
| Epic MyChart      | S1、S3、S4、S5、S6    | 5     | 5     | 患者门户    | E1/E3（B27）：eCheck-in、questionnaires、billing 与沟通；原生数据闭环。                                                                                                                  |
| Abridge           | 无                    | 0     | 4     | 诊室内语音  | E3（B26）：EHR 写入只服务 ambient note，不覆盖任何 intake 环节。                                                                                                                         |
| Availity          | S2                    | 1     | 3     | 交易 API    | E3（B42）：多 payer eligibility/claims/PA；无患者 intake 入口。                                                                                                                          |
| Waystar           | S2                    | 1     | 3     | RCM 套件    | E3（B43）：eligibility/PA/denial；无患者 intake 入口。                                                                                                                                   |
| Klara（ModMed）   | S1、S3、S5、S6        | 4     | 4     | 消息/表单   | E3（B54）：短信、在线预约、intake 表单与保险信息、数字化 check-in、文本支付；数据直进 ModMed EHR/PM，跨 EHR 未见公开条目。                                                               |
| Getperspective.ai | S1、S6                | 2     | 3     | 网页对话    | E3（B51）：Concierge agent 对话式采集症状、病史、用药与紧急度，结构化字段进 EHR，标记分诊；完成率约 90% 为厂商口径。                                                                     |
| Suki              | 无                    | 0     | 4     | 诊室内语音  | E3（B55）：ambient 记录与 note 同步进 EHR，与 Epic、Oracle Health、athenahealth、MEDITECH 深度集成；不覆盖 intake。                                                                      |
| pVerify           | S2                    | 1     | 3     | 交易 API    | E3（B56）：实时 eligibility 核验 API（270/271），面向 RCM/EHR/PM 与移动应用；无患者入口。                                                                                                |
| Eligible          | S2                    | 1     | 3     | 交易 API    | E3（B57）：API-first 保险计费层（eligibility、估价、claims、remits），311,000+ providers；无患者入口。                                                                                   |
| Stedi             | S2                    | 1     | 3     | 交易 API    | E3（B58）：headless clearinghouse，实时 270/271、claims、3,500+ payer；无患者入口。                                                                                                      |
| Genesys           | S1、S2                | 2     | 4     | 语音原生    | E3（B59）：Health CX 为 Epic 原生集成（Epic workshop program），自然语言 bot 做身份核验；700+ 医疗客户、Top10 中 8 家；FAQ 口径称 AI 可做预约、随访与 insurance verification。           |
| Oracle Health     | S1、S3、S5、S6        | 4     | 5     | 患者门户    | E1/E3（B60/B61）：官方文档与产品页显示 portal 覆盖 check-in 与 registration 流程、预就诊文书、账单支付与患者问卷；EHR 原生。                                                             |
| Optum/Change      | S1、S2、S5            | 3     | 3     | RCM 套件    | E3（B62）：Patient Financial Clearance 称一个方案内做 digital intake、eligibility checks、coverage discovery、cost estimates 与 prior authorization，实时连 payer；无患者对话入口。      |
| Nuance DAX        | 无                    | 0     | 4     | 诊室内语音  | E3（B63/B65/B66）：nuance.com 与 dragon.nuance.com 均指向 Microsoft，DAX 并入 Dragon Copilot（ambient 文档、EHR 集成）；不覆盖 intake。                                                  |

置信度与方向性声明：新规则采用「公开资料未提及即不计」的保守口径，这会系统性低估公开材料少的厂商——包括 Talkdesk 的回写能力，也包括只有官方营销页可引的 Oracle Health 与 Optum。因此图中分数是「公开证据的下界」，不是能力上限；任何一家的 POC 结果都可以替换对应格，替换后按同一公式重算即可。

所以：重做后 Talkdesk 回到同类可比位置——与 Five9（2/4）、Genesys（2/4）、NICE（3/4）同处 contact center 类，且 Y 低于三家；intake 原生玩家 Phreesia（5/4）、Yosi（5/4）、Clearwave（4/4）、Luma（4/4）、Klara（4/4）、Oracle Health（4/5）与 Epic MyChart（5/5）都在它前方。可主张的差异只剩电话入口归属与客户存量，写回、异常队列与审计仍只能作为 POC 假设。

## 6.3 关键玩家证据

结论：关键玩家的能力判断都能回到附录 B 的公开材料。

表 6-5 回答：关键玩家的可核验事实、证据等级与对竞争判断的含义。

|                                                 |                                                                                                                                                                                                                       |                                 |                                                                                                       |
|-------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------|-------------------------------------------------------------------------------------------------------|
| 玩家                                            | 公开可核验事实                                                                                                                                                                                                        | 证据等级                        | 对竞争判断的含义                                                                                      |
| Phreesia                                        | FY2026 10-K 披露约 1.8 亿次 facilitated patient visits、平均 4,658 个 healthcare services clients、总收入 4.806 亿美元、patient payment volume 48 亿美元；公司称美国每六次 ambulatory visits 约有一次通过其平台完成。 | E1（SEC 文件）；营销口径另计 E3 | 最成熟的 intake/access/payments 平台型竞品，已从 check-in 扩展到 affordability、outcomes 和 VoiceAI。 |
| Luma Health                                     | 公开资料显示支持 EHR 双向集成、scheduling、intake、eligibility、payments、care gaps、多语言沟通和 Queue Manager。                                                                                                     | E3；客户案例为厂商披露          | 从 patient engagement 向 operational AI 和 clinic floor 扩展。                                        |
| Artera                                          | 2026 年推出 Artera Intake/Intake Hub，支持 SMS（Short Message Service，短消息服务）/RCS、web、voice AI、EHR write-back、复杂表单和 consent；公开资料称覆盖 109 种语言、每年 22 亿次 communications。                  | E3                              | 消息渠道规模强，正在把 agentic intake 接入 EHR 工作流。                                               |
| Clearwave                                       | 公开资料称平台由 8 个 AI agents 组成，覆盖 Voice AI、scheduling、digital registration、kiosk、eligibility、payments；连接 900+ payer networks、累计 20 亿次 eligibility checks。                                      | E3                              | 前台、kiosk 和 eligibility 是核心，数字主要是厂商自述。                                               |
| Notable                                         | 公开定位为 EHR-integrated AI assistants，覆盖 patient intake、scheduling、messaging、billing 和运营自动化。                                                                                                           | E3                              | AI 工作流与 EHR 集成是卖点，但公开资料无法证明其拥有 contact center 网络效应。                        |
| Abridge / Nuance DAX / Suki                     | 均聚焦 ambient documentation、临床对话转写和 note 生成；Abridge、Nuance 在大型 health system 中公开案例较多。                                                                                                         | E3；部分合作来自新闻稿          | 证明语音 AI 在诊室内已成立，但不能外推到电话 registration。                                           |
| Epic MyChart                                    | Epic 公开文档显示 MyChart 支持 eCheck-in、questionnaires、appointment、billing 与患者沟通；open.epic 提供大量 API。                                                                                                   | E1/E3；官方文档与营销材料区分   | EHR 原生能力是独立厂商必须兼容的现实基线。                                                            |
| Availity / Waystar / Stedi / pVerify / Eligible | 公开产品资料覆盖 eligibility API、clearinghouse、claim status、RCM workflow 和开发者 API；Stedi 更强调现代 EDI/API 开发体验。                                                                                         | E3；部分交易能力需客户合同验证  | 保险交易不是无人提供，难点在嵌入电话流程、异常处理和客户合约。                                        |

所以：关键玩家结论必须逐条回到附录 B，厂商自述不能单独支撑市场领先判断。

## 6.4 已占据位置、空白位置与空白成因

结论：空白不在功能层，在跨系统闭环与责任归属。

**6.4.1 客户、场景、缺失项与代价**

结论：客户为缺失能力付出的代价可以逐条列出。

表 6-6 回答：哪些客户在什么场景下为缺失的能力付出代价。

|                    |                                                    |                                                            |             |                       |
|--------------------|----------------------------------------------------|------------------------------------------------------------|-------------|-----------------------|
| **客户**           | **场景**                                           | **缺少 X 导致的代价**                                      | **证据**    | **口径**              |
| 中型集团/MSO/FQHC  | 电话高峰中的 eligibility/PA 异常无法在同一通话闭环 | 36,864 美元 eligibility 返工；151,200 美元可预防 denial    | B19/B04/B08 | 8 模型值，需 POC 替换 |
| 集中 access center | 未接来电、语音邮件和人工回呼                       | 96,000 美元员工处理时间                                    | B19         | 8 模型值              |
| 多地点医疗集团     | EHR/PM 回写断裂，外部订单和文档需人工处理          | B40：9 个月超过 600 小时人工 review；8 重复采集 9,600 美元 | B40         | 公开案例与模型值      |
| LEP/低健康素养患者 | 表单理解困难、口译和重复沟通                       | 32,400 美元 interpreter 外包                               | B38         | 8 模型值              |

所以：这些代价必须逐条对应到客户可指认的岗位和预算，否则不能作为购买理由。

**6.4.2 替代方案检验：成熟产品拼起来能解决到什么程度**

结论：成熟组件能覆盖单点，拼不出同一通电话里的统一上下文。

表 6-7 回答：成熟组件拼起来能覆盖到什么程度，拼不出来的是什么。

|          |                                                            |                                                            |          |
|----------|------------------------------------------------------------|------------------------------------------------------------|----------|
| **组件** | **可解决部分**                                             | **拼不出来或需要额外处理的部分**                           | **证据** |
| Phreesia | intake、check-in、eligibility、payments 和部分 EHR/PM 集成 | 不证明其可统一客户现有 contact center 的语音异常编排       | B20/B21  |
| Availity | 多 payer eligibility、claims、PA portal 和交易网络         | portal/网络为主，跨系统上下文和统一责任归属仍需集成        | B42      |
| Waystar  | RCM、eligibility、PA、denial 和规则引擎                    | 套件围绕 RCM，不拥有患者通话全渠道体验                     | B43      |
| Epic     | EHR 原生工作流、MyChart、审计和回写                        | 非 Epic 环境、第三方 contact center 与跨厂商异常不自动解决 | B27      |
| 前台人工 | 异常判断、患者沟通、补录和兜底                             | 高峰期仍受电话量、工时和人员稳定性限制                     | B19      |

\[判断\] 基础 intake、eligibility、PA、EHR 回写都能由成熟组件部分覆盖；拼不出来的是同一通电话中的统一上下文、异常自动分级、跨厂商审计和责任归属。

所以：拼装方案能覆盖单点，覆盖不了同一通电话里的统一上下文与责任归属。

**6.4.3 需求空白与打包机会的分开结论**

结论：这是「部分满足」，不是「无人市场」。

表 6-8 回答：需求空白与打包机会分别是哪一类判断。

|              |                                                             |                                                                  |
|--------------|-------------------------------------------------------------|------------------------------------------------------------------|
| **判断类型** | **结论**                                                    | **理由**                                                         |
| 需求空白     | 未确认基础 intake/eligibility/PA 存在无人满足的需求空白。   | Phreesia、Availity、Waystar、Epic 等已覆盖关键单点或模块。       |
| 打包机会     | 成立。P1 是跨语音、交易、异常、审计和回写的编排与打包机会。 | 客户仍需承担多厂商采购、集成、系统切换、人工异常和责任分割成本。 |

所以：这里不能包装成“无人市场”；更准确的判断是“痛点已被部分满足，但低成本一体化闭环尚未被公开证据证明标准化”。

# 7 目标客户群体分析（ICP）：先选滩头客户，不选产品方向

## 7.1 客户分层

结论：中型集团、MSO 与 FQHC 的痛点与预算最集中。

表 7-1 回答：七类客户细分在规模、痛感与当前解决方式上的差异。

|                           |                                                                                                                                                                |                                                      |                                                         |                                            |                                                    |                                                      |                                  |
|---------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------|---------------------------------------------------------|--------------------------------------------|----------------------------------------------------|------------------------------------------------------|----------------------------------|
| 细分                      | 数量与规模                                                                                                                                                     | 患者/业务量级                                        | 当前解决方式                                            | 痛感                                       | 付费能力                                           | 决策链与周期                                         | 与 Talkdesk 重合度               |
| 独立小诊所（1–10 位医生） | AMA 2024 数据：47.4% 医生在 10 人及以下诊所，但该口径按医生数而非机构数。                                                                                      | 单店量有限；新患者 packet 和电话量不稳定。           | 纸质/portal 表单、PM 自带 eligibility、人工电话。       | 人员紧张但痛点分散。                       | 弱；额外软件预算有限。                             | practice manager/医生 owner，决策快但价格敏感。      | 中低；企业销售模型不易覆盖长尾。 |
| 中型诊所集团/MSO/FQHC     | 多地点、统一后台或集中 access center；FQHC 受联邦资助并承担社区服务。                                                                                          | 年数万到数十万 visits，电话与表单集中。              | EHR/PM、contact center、clearinghouse、外包与人工并行。 | 强；电话等待、资格返工、多语言和合规集中。 | 中高；可走 IT、patient access、RCM、外包服务科目。 | CIO/COO/practice manager/合规/财务，周期数月。       | 高；Evara 是公开重合样例。       |
| 医院集团/IDN              | 美国约 6,100 家医院；大型 IDN 拥有多医院、门诊和专科。                                                                                                         | 门诊、急诊、住院和附属诊所量级大。                   | 企业 EHR、Patient Access Center、RCM、多个专科系统。    | 强但流程复杂。                             | 强；预算明确但项目门槛高。                         | 多部门、安全、隐私、EHR 治理；周期 6–18 个月。       | 高；Memorial 是公开样例。        |
| ASC                       | MedPAC（Medicare Payment Advisory Commission，美国 Medicare 支付政策咨询机构）：2024 年 6,436 家 Medicare-certified ASC，3.4 百万 FFS Medicare beneficiaries。 | 术前 registration、VOB、consent 和临床病史集中。     | EHR/PM、clearinghouse、术前 packet、人工电话。          | 中高；术前资料缺失会影响排程和收款。       | 中；连锁 ASC 强，单店有限。                        | ASC administrator/medical director/owner，周期中等。 | 中；可作为第二波场景。           |
| 急诊与急救体系            | 医院内 ED，受 EMTALA 和临床优先级约束。                                                                                                                        | walk-in 量大，registration 常让位于临床评估。        | triage、bed management、事后补登记。                    | 流程痛但不是本报告主场景。                 | 取决于医院预算。                                   | 医院治理复杂。                                       | 低到中；只做流程对照。           |
| Payer                     | KFF/AMA 数据显示保险市场高度集中，大型 payer 同时有 member service 和 provider connectivity。                                                                  | member calls、benefits、claim status、PA 状态量大。  | CCaaS、CRM、claims system、门户与 API。                 | member experience 和运营成本明确。         | 强；预算集中。                                     | procurement/security/IT/operations，周期较长。       | 高；Talkdesk 有 payer 业务线。   |
| 渠道方：EHR/clearinghouse | Epic、Oracle、athena、eClinicalWorks、Availity、Waystar 等。                                                                                                   | 可通过 marketplace 或 embedded module 触达大量客户。 | 原生模块、伙伴集成、API。                               | 渠道需要明确互补性。                       | 合作分成或 embedded license。                      | 伙伴认证与联合销售周期。                             | 中高；是进入市场的必要杠杆。     |

来源：诊所规模 B36（AMA 2024，47.4% 医生在 ≤10 人诊所，按医生数口径）；医院约 6,100 家为行业公开常数、ASC 6,436 家与 3.4 百万 beneficiaries 为 B33（MedPAC 2024）；payer 集中度 B35（KFF 2026）；FQHC/IDN 样例 B31（Evara）/B32（Memorial）。痛感、付费能力、决策链、重合度为基于上述来源的分析判断（E3 为主），非公开统计；逐维依据见附录 F。

所以：资源应先投向痛点和预算集中的中型客户，而不是分散覆盖所有客户层级。

## 7.2 ICP 加权打分

结论：ICP 加权后中型集团、MSO 与 FQHC 得分最高。

表 7-2 回答：五维加权下各细分的得分与排序。

|                        |          |          |              |            |            |        |                                     |
|------------------------|----------|----------|--------------|------------|------------|--------|-------------------------------------|
| 细分                   | 痛感 25% | 预算 25% | 决策速度 20% | 可触达 15% | 扩张性 15% | 加权分 | 结论                                |
| 独立小诊所             | 4        | 2        | 5            | 3          | 2          | 3.10   | 不适合作为直销滩头                  |
| 中型集团/MSO/FQHC      | 4        | 4        | 4            | 4          | 5          | 4.15   | 滩头细分                            |
| 医院集团/IDN           | 4        | 5        | 2            | 4          | 5          | 3.95   | 第二波重点                          |
| ASC                    | 4        | 3        | 4            | 3          | 4          | 3.55   | 第二波场景扩展                      |
| 急诊体系               | 3        | 3        | 2            | 2          | 3          | 2.65   | 不作为目标客户                      |
| Payer                  | 3        | 5        | 2            | 4          | 4          | 3.65   | 合作/第二波，不先替代 provider 流程 |
| EHR/clearinghouse 渠道 | 3        | 4        | 3            | 3          | 5          | 3.60   | 作为 go-to-market 杠杆              |

打分依据：五维权重（痛感 25%、预算 25%、决策速度 20%、可触达 15%、扩张性 15%）为本报告设定的分析模型，不是公开数据。各细分得分由表 7-1 的公开来源（B36/B33/B35/B31/B32）与 B17/B19/B48 的优先级证据按五维换算得出，属分析判断（详见附录 F 表 F-1）。该打分只排序客户优先级，不参与第 10 章方向打分，也不构成投资结论。

\[结论\] 滩头细分选择中型 ambulatory 诊所集团、MSO 与 FQHC；第二波扩展为医院集团/IDN 与 ASC。该结论只回答客户优先顺序，不构成产品 wedge 或投资 Go 结论。

所以：滩头客户应选中型集团、MSO 与 FQHC，第二波再考虑医院集团与 ASC。

## 7.3 用户、买家与预算承担者

结论：使用者、经济买家与预算承担者是三个不同的人。

表 7-3 回答：每个细分的用户、买家与预算承担者分别是谁。

|                   |                                                    |                                                 |                                         |                                                                     |
|-------------------|----------------------------------------------------|-------------------------------------------------|-----------------------------------------|---------------------------------------------------------------------|
| 细分              | 用户                                               | 买家/签字人                                     | 预算承担者                              | 关键判断                                                            |
| 中型集团/MSO/FQHC | 患者、scheduler、contact center agent、MA、billing | CIO/COO/CMO/practice manager                    | 机构 IT、patient access、RCM 或外包预算 | 用户和买家不完全重合，需要同时证明员工工时与收入漏损。              |
| IDN               | 集中 Patient Access Center、专科诊所、前台、患者   | CIO、digital officer、CFO、合规、EHR governance | 企业 IT 与 RCM 预算                     | 付费能力强但安全、集成和变更治理会拉长周期。                        |
| 小诊所            | 患者、前台、医生 owner                             | practice manager/owner                          | 业主经营预算                            | 决策快但 ACV 低，直销 CAC 容易吞噬毛利。                            |
| Payer             | member、provider、payer agent                      | payer operations/IT/procurement                 | payer 运营与技术预算                    | 适合用 Talkdesk 存量关系切入，但不能直接解决 provider 侧 EHR 回写。 |

来源：买家、签字人与预算科目划分由 5.2 的四预算池、B17/B19 的采购优先级与 B31/B32 客户案例归纳，属分析框架；「直销 CAC 吞噬毛利」「渠道锁死」为结合第 8 章成本模型的推断，非公开统计。

所以：销售推进必须同时找到使用者、经济买家和预算承担者，否则即使痛点明确也难成交。

## 7.4 Talkdesk 现有医疗客户的含义

结论：现有客户案例只证明入口可深化，不证明产品已完成。

\[事实\] Evara Health 案例 显示其为 FQHC，公开资料称约 60,000 患者、最多 250,000 visits；Talkdesk 与 Epic EHR 集成后，45% 通话量由自动化系统处理，等待时间下降 98%。

\[事实\] Memorial Healthcare System 案例 显示其将 12 个本地 contact centers 合并为一个 Patient Access Center；公开资料称 abandonment rate 改善、service level 提升 30%，并使用 Epic EHR 集成。

\[推断\] 公开案例支持“从已有集中 access center 客户深化”的路径，不支持先建立大规模长尾小诊所直销团队。

所以：现有客户案例只能证明深化入口可行，不能外推为标准化产品已经完成。

## 7.5 反例：Phreesia 为什么能从小诊所长尾做起

结论：Phreesia 的长尾路径依赖 EHR 集成与渠道，不能直接复制。

\[事实\] Phreesia 的公开发展路径依赖 EHR/PM 集成、标准化 check-in 产品和渠道伙伴，随着客户规模扩大再进入 health system、specialty 和 payments。其单位经济建立在产品化部署和伙伴网络上。

\[推断\] Talkdesk 现有企业销售、contact center 和客户成功模型更适合中大型集中 access center；若未来覆盖小诊所，应优先通过 EHR/clearinghouse marketplace、自助化或渠道分成，而不是复制高接触直销。

所以：小诊所市场应通过渠道或自助模式评估，不应占用滩头阶段的企业直销资源。

# 8 商业价值测算：只算钱，不做方向判断

## 8.1 客户侧价值：代表滩头客户的年化模型

结论：代表客户年化 gross value 为 369,264 美元，其中大部分是软节省。

\[事实\] 本章节只覆盖 7 选出的滩头客户：中型 ambulatory 诊所集团、MSO 与 FQHC。预算承担者为机构 IT、patient access、RCM 或外包预算。市场规模采用窄口径 patient intake 数字。

表 8-1 回答：客户价值模型的每个参数取什么值、来源是什么、POC 如何替换。

|                                   |                                                            |              |                                                     |                                                                 |                           |                                                            |                                    |
|-----------------------------------|------------------------------------------------------------|--------------|-----------------------------------------------------|-----------------------------------------------------------------|---------------------------|------------------------------------------------------------|------------------------------------|
| **参数**                          |                                                            | **基线值**   |                                                     | **参数来源**                                                    |                           | **POC 替换方式**                                           |                                    |
| 年 visits                         |                                                            | 120,000      |                                                     | 7.1 对中型集团“年数万到数十万 visits”的中位规划值；\[模型假设\] |                           | 从 EHR/PM 导出 12 个月实际 encounters                      |                                    |
| billable claims                   |                                                            | 126,000      |                                                     | visits × 1.05；\[模型假设\]                                     |                           | 按 claim 系统实际去重计数                                  |                                    |
| registration-related interactions |                                                            | 100,000      |                                                     | visits × 83.3%；\[模型假设\]                                    |                           | 电话、短信、portal、kiosk 事件合并去重                     |                                    |
| 自动化完成量                      |                                                            | 60,000       |                                                     | automation completion rate 60%；\[模型假设\]                    |                           | 按成功完成且无需人工补录的事件计数                         |                                    |
| fully loaded labor cost           |                                                            | 32 美元/小时 |                                                     | \[模型假设\]；包含工资、福利、税费和管理摊销                    |                           | 用客户 payroll 与 benefits 数据替换                        |                                    |
| LEP visits 占比                   |                                                            | 12%          |                                                     | 4.4 语言可及性问题存在；具体比例为\[模型假设\]                  |                           | 按 EHR 语言字段和 interpreter 发票计算                     |                                    |
| no-show 率                        |                                                            | 8%           |                                                     | \[模型假设\]；7 已确认电话和排程集中                            |                           | 按 EHR appointment status 计算                             |                                    |
| registration-related denial 率    |                                                            | 2.5%         |                                                     | \[模型假设\]；11.6 已说明公开口径不可统一                       |                           | 按 denial reason code 筛选身份/资格/授权类原因             |                                    |
| 平均 claim 金额                   |                                                            | 160 美元     |                                                     | \[模型假设\]                                                    |                           | 按客户过去 12 个月 allowed amount 或 expected payment 计算 |                                    |
| **价值项**                        | **公式**                                                   |              | **基线值与改进幅度**                                | **年化金额**                                                    | **预算科目**              |                                                            | **参数来源**                       |
| 员工处理时间                      | 自动化完成量 × 节省分钟 ÷ 60 × fully loaded cost           |              | 60,000 次；每次 8 分钟降至 5 分钟，节省 3 分钟      | 96,000 美元                                                     | patient access / 外包预算 |                                                            | 7.3；模型参数待 POC 替换           |
| eligibility 返工                  | 异常 visits × 基线分钟 × 改进比例 ÷ 60 × fully loaded cost |              | 14,400 次异常；12 分钟，减少 40%                    | 36,864 美元                                                     | RCM                       |                                                            | 11.4 失败模式；模型参数待 POC 替换 |
| 可预防 denial                     | claims × denial 率 × 可避免比例 × 平均 claim 金额          |              | 126,000 claims；2.5% 相关 denial；30% 可避免        | 151,200 美元                                                    | RCM                       |                                                            | 11.6；模型参数待 POC 替换          |
| no-show 空位恢复                  | visits × no-show 率 × 恢复比例 × contribution margin       |              | 9,600 次 no-show；恢复 10%；每次 margin 45 美元     | 43,200 美元                                                     | patient access            |                                                            | 7.1；模型参数待 POC 替换           |
| interpreter 外包                  | LEP visits × 平均分钟 × 替代比例 × 单价                    |              | 14,400 次；6 分钟；30% 例行采集替代；1.25 美元/分钟 | 32,400 美元                                                     | patient access / 外包预算 |                                                            | 4.4；模型参数待 POC 替换           |
| 重复采集返工                      | 重复事件数 × 分钟 × 减少比例 ÷ 60 × fully loaded cost      |              | 18,000 次；4 分钟；减少 25%                         | 9,600 美元                                                      | 机构 IT / patient access  |                                                            | 3.6 三类摩擦；模型参数待 POC 替换  |

\[事实\] 代表客户年化 gross value 合计为 369,264 美元。其中人力相关 142,464 美元，收入漏损相关 194,400 美元，语言外包相关 32,400 美元。

<img src="assets/research-cn/media/image3.png" style="width:6.5in;height:3.25in" />

图 8-1 代表滩头客户年化价值瀑布图；金额为模型输出，不是客户已实现金额。

\[事实\] 员工时间节省不一定立刻减少现金支出，可能表现为加班减少、外包减少或员工被重新分配到更高价值任务。

\[事实\] denial 避免金额只有在 claim 实际提交、原因码可追踪且回款或避免拒付被确认后，才能计入已实现价值。

参数来源与取值理由：9 个基线参数的公开锚点与假设性质逐条列于表 8-1 与附录 D 表 D-1，并在新增附录 F 表 F-2 补充取值理由。其中自动化完成率 60%、fully loaded cost 32 美元/小时、LEP 12%、平均 claim 160 美元、贡献毛利 45 美元均为\[模型假设\]，无单一公开来源，取值理由与 POC 替换路径见附录 F 表 F-2；no-show 8%、denial 2.5%、interpreter 1.25 美元/分钟有公开区间锚点（B39/F 新增来源），仍按客户基线替换。所有金额为模型输出，不是客户已实现金额。

所以：客户价值只有在工时、返工、denial 和回款数据可追踪时才能计入已实现 ROI。

## 8.2 Talkdesk 商业价值：收费方式、ACV 与成本边界

结论：代表客户 ACV 为 105,000 美元，ARR 只计入可重复部分。

表 8-2 回答：三种收费方式的规划区间、适用价值项与风险。

|                           |                       |                                             |                                                        |
|---------------------------|-----------------------|---------------------------------------------|--------------------------------------------------------|
| 收费方式                  | 规划区间              | 适用价值项                                  | 主要风险                                               |
| per seat                  | 150–250 美元/seat/月  | 真人坐席平台、Agent Workspace、routing、QA  | 若客户自动化后坐席数下降，收入增长受限                 |
| per successful completion | 1.0–2.0 美元/次       | 自动 registration、check-in、预约改期       | 必须定义成功口径，不能把系统失败或患者中途退出计为成功 |
| per verification          | 0.5–1.5 美元/次       | eligibility、benefits、PA 状态查询          | payer 超时或无响应不应向客户按成功收费                 |
| platform add-on           | 20,000–40,000 美元/年 | 治理、审计、安全、connector 管理、dashboard | 客户会要求证明相对 EHR 原生模块的增量                  |

\[模型\] 代表客户 ACV（Annual Contract Value，年度合同价值）由三部分组成：8 个 seats × 180 美元 × 12 个月 = 17,280 美元；platform add-on 24,000 美元；60,000 次 successful completion × 1.2 美元 = 72,000 美元；合计 113,280 美元。规划取 105,000 美元作为保守 ACV 中点。

\[模型\] ARR（Annual Recurring Revenue，年度经常性收入）只计入 recurring seat、platform 和 usage，不含一次性 setup fee。一次性 setup 规划为 25,000 美元，用于安全、接口、培训和流程配置。

表 8-3 回答：ACV 与 ARR 的商业参数如何拆分。

|                                                |              |                                                                           |
|------------------------------------------------|--------------|---------------------------------------------------------------------------|
| 商业参数                                       | 规划值       | 说明                                                                      |
| 目标 ACV                                       | 105,000 美元 | 对应客户 gross value 369,264 美元，value/ACV 约 3.5 倍                    |
| hosting/AI/telephony 成本                      | ACV 的 22%   | \[模型假设\]；对应 gross margin 约 78%，规划保守按 70% 管理               |
| CAC（Customer Acquisition Cost，客户获取成本） | 45,000 美元  | \[模型假设\]；含销售、市场、解决方案工程和售前分摊                        |
| implementation 成本                            | 35,000 美元  | \[模型假设\]；若 setup fee 为 25,000，首年服务部分需要单独核算            |
| CAC payback period                             | 约 7.3 个月  | 按 105,000 美元 ACV、70% gross margin 计算：45,000 ÷ (105,000 × 70% ÷ 12) |

所以：定价必须与可验证价值和交付成本匹配，不能只按软件功能清单定价。

## 8.3 SAM / SOM：从 5 窄口径市场收敛

结论：从窄口径 TAM 收敛到 SOM，结果只剩规划意义。

\[事实\] 窄口径 patient intake software 2026 年公开估算为 21.1–26.0 亿美元；本模型取中点 23.55 亿美元作为 TAM（Total Addressable Market，总可服务市场）参考。

表 8-4 回答：从窄口径 TAM 到 SOM 的每一步收敛公式与结果。

|                       |            |                          |              |              |                |                                                             |                                        |     |
|-----------------------|------------|--------------------------|--------------|--------------|----------------|-------------------------------------------------------------|----------------------------------------|-----|
| **收敛步骤**          |            | **公式**                 |              | **结果**     |                | **口径说明**                                                |                                        |     |
| 窄口径 TAM 中点       |            | (21.1 + 26.0) ÷ 2        |              | 23.55 亿美元 |                | 直接引用 5 三个窄口径来源的区间端点                         |                                        |     |
| 美国市场参考          |            | 23.55 亿 × 42.25%        |              | 9.95 亿美元  |                | 42.25% 来自 5 已引用的 North America 占比，作为美国保守代理 |                                        |     |
| 滩头 SAM              |            | 9.95 亿 × 35%            |              | 3.48 亿美元  |                | 35% 为中型集团/MSO/FQHC 可服务比例，\[模型假设\]            |                                        |     |
| 三年 SOM（top-down）  |            | 3.48 亿 × 1.5%           |              | 522 万美元   |                | top-down 三年可获得 ARR                                     |                                        |     |
| 三年 SOM（bottom-up） |            | 48 个客户 × 105,000 美元 |              | 504 万美元   |                | 48 个可成交客户为\[模型假设\]，与 top-down 交叉校验         |                                        |     |
| **情景**              | **客户数** |                          | **平均 ACV** |              | **ARR**        |                                                             | **关键假设**                           |     |
| 保守                  | 25         |                          | 105,000 美元 |              | 2,625,000 美元 |                                                             | 销售周期拉长，connector 标准化慢于预期 |     |
| 基准                  | 48         |                          | 105,000 美元 |              | 5,040,000 美元 |                                                             | top-down 与 bottom-up 基本收敛         |     |
| 进取                  | 75         |                          | 105,000 美元 |              | 7,875,000 美元 |                                                             | EHR/clearinghouse 渠道带来可复制成交   |     |

所以：SAM/SOM 只能作为规划边界，实际销售目标必须由可成交客户数和 ACV 校验。

## 8.4 敏感性分析：最敏感假设是 automation completion rate

结论：最敏感假设是 automation completion rate。

<img src="assets/research-cn/media/image4.png" style="width:6.5in;height:3.28421in" />

图 8-2 关键假设上下浮动 30% 的年化价值敏感性；automation completion rate 影响多个价值项。

表 8-5 回答：每条关键假设上下浮动 30% 对年化价值的影响。

|                                |              |                        |                        |                                                                     |
|--------------------------------|--------------|------------------------|------------------------|---------------------------------------------------------------------|
| 假设                           | 基准影响金额 | 下行 -30%              | 上行 +30%              | 解释                                                                |
| automation completion rate     | 174,864 美元 | 总价值减少 52,459 美元 | 总价值增加 52,459 美元 | 同时影响员工时间、eligibility、interpreter 和重复采集，是最敏感假设 |
| registration-related denial 率 | 151,200 美元 | 减少 45,360 美元       | 增加 45,360 美元       | 客户原因码口径决定该假设可信度                                      |
| 平均 claim 金额                | 151,200 美元 | 减少 45,360 美元       | 增加 45,360 美元       | 必须使用客户实际 allowed/expected payment                           |
| fully loaded labor cost        | 142,464 美元 | 减少 42,739 美元       | 增加 42,739 美元       | 影响所有人力节省项                                                  |
| no-show 恢复效果               | 43,200 美元  | 减少 12,960 美元       | 增加 12,960 美元       | 需要对照组，避免把自然回填误计为效果                                |
| interpreter 单价               | 32,400 美元  | 减少 9,720 美元        | 增加 9,720 美元        | 以实际合同和发票为准                                                |

\[结论\] 最敏感的单条假设是 automation completion rate（自动化完成率）。POC 若只演示 bot 能对话，而不能证明成功完成、无需人工补录且可审计，就无法支撑最核心的价值。

所以：POC 应优先把 automation completion rate 测准，其他假设的浮动影响都小于它。

## 8.5 POC 价值证明：8 周内让客户看到钱

结论：8 周 POC 必须让客户看到可审计的任务完成与经济价值。

表 8-6 回答：8 周 POC 每个阶段交付什么、用什么口径证明价值。

|                                 |                                                                                                                 |                    |                                                                                          |
|---------------------------------|-----------------------------------------------------------------------------------------------------------------|--------------------|------------------------------------------------------------------------------------------|
| 时间                            | 动作                                                                                                            | 客户可见输出       | 价值证明口径                                                                             |
| 第 0 周                         | 取过去 4–8 周通话、EHR/PM、denial、no-show、interpreter、payroll 数据；确定 2 个站点或 1 个集中 access center。 | 基线 dashboard     | AHT（Average Handling Time，平均处理时长）、返工量、denial reason、no-show、语言服务成本 |
| 第 1–2 周                       | 完成只读接口和 sandbox eligibility；先不写 EHR。                                                                | 字段映射和审计样例 | 确认 member ID、DOB、payer、response code 可追踪                                         |
| 第 3–4 周                       | shadow mode：AI 与人工并行，但不直接面向全部患者。                                                              | 人机对比报告       | 比较完成率、错误率、缺失字段、平均处理时间                                               |
| 第 5–6 周                       | 低风险 live flow：自动 registration、benefits 查询、异常转人工；带审计的受控 write-back。                       | 每周价值流水       | 成功完成次数、节省分钟、转人工原因、失败原因                                             |
| 第 7–8 周                       | 扩大样本并复盘财务口径；形成年度化 run-rate。                                                                   | 8 周 POC 价值报告  | 实际节省工时 × loaded cost、恢复空位 × margin、避免 denial × 金额、interpreter 发票减少  |
| POC KPI                         | 基线                                                                                                            | 8 周目标           | 为什么客户能看到钱                                                                       |
| AHT                             | 8 分钟                                                                                                          | 降至 5.5 分钟以内  | 直接换算工时和加班/外包需求                                                              |
| successful automation rate      | 0                                                                                                               | ≥50%               | 只统计无需人工补录的成功事件                                                             |
| eligibility first-pass response | 待基线                                                                                                          | ≥90%               | 减少 billing 返工和患者二次沟通                                                          |
| 返工队列                        | 待基线                                                                                                          | 下降 ≥25%          | 按队列关闭数量和处理分钟计算                                                             |
| no-show                         | 8%                                                                                                              | 相对下降 ≥8%       | 需要对照组确认空位恢复                                                                   |
| 年化价值 run-rate               | 0                                                                                                               | ≥250,000 美元      | 8 周实际值年度化，不把未验证假设写成已实现收入                                           |

所以：POC 应优先测量可审计的任务完成和经济价值，而不是收集主观满意度。

# 9 Talkdesk 资产与“为什么是我们”：优势在对话入口与编排，不在已证明的表单存量

## 9.1 结论

结论：优势在对话入口与编排，不在已证明的表单存量。

\[事实\] 公开资料可证明 Talkdesk 拥有 voice、CCaaS、IVR/routing、agent workspace、CXA、QA（Quality Assurance，质量保证）/analytics、医疗行业云和合规能力。公开资料不能证明 Talkdesk 已经拥有覆盖 registration、eligibility、EHR write-back、PA/notification 的完整标准化 patient intake 套件。

所以：Talkdesk 的可防守切入点是对话编排和人工升级，不是宣称已拥有完整 intake 套件。

## 9.2 资产盘点

结论：可复用资产集中在 CCaaS、AI agent 与集成层。

表 9-1 回答：Talkdesk 每项资产的公开证据、可能优势与未证明边界。

|                          |                                                                                                                             |                                                                                                                   |                                                                                                               |
|--------------------------|-----------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------|
| 资产                     | 公开证据                                                                                                                    | 为什么可能是 Talkdesk 而不是 Phreesia/Notable/Epic                                                                | 未证明边界                                                                                                    |
| 电话与语音通道           | Healthcare Experience Cloud 公开页面列出 web、email、SMS、mobile app、virtual agent、live agent 和 voice。                  | Phreesia/Notable 从表单、check-in 或 EHR workflow 切入；Talkdesk 原生处理实时通话、中断、语气、转人工和通话质量。 | 语音入口不等于能完成保险交易或 EHR 回写。                                                                     |
| IVR / Navigator          | 产品矩阵包含 Navigator；医疗页面列出患者识别、预约、路由和自助流程。                                                        | 可在通话开始时识别 intent 并决定自助、排队或专用工作流；表单厂商通常不控制企业电话路由。                          | 传统 IVR 菜单体验与 GenAI 语音 agent 的实际完成率需实测。                                                     |
| Agent Workspace          | Talkdesk 公开资料强调统一 agent desktop、EHR/CRM（Customer Relationship Management，客户关系管理）信息和 next-best-action。 | 可减少 contact center agent 重复询问并把虚拟 agent 收集的信息交给真人。                                           | 不同 EHR/PM 接口和客户权限需要逐项目验证。                                                                    |
| CXA 自主 agent 编排      | 2025 医疗 AI agents 新闻稿称可接入 EHR 与 claims systems，处理 scheduling、benefits、PA、prescription refill 等。           | Talkdesk 可把对话 agent、子任务、人工坐席和系统调用放进同一治理框架。                                             | 新闻稿证明产品方向，不证明所有 connector 已开箱可用或客户已规模化部署。                                       |
| 医疗行业存量客户         | Evara、Memorial 等公开案例覆盖 FQHC 与 IDN。                                                                                | 已有合规审查、EHR 集成和 contact center 改造基础，可降低同类客户信任成本。                                        | 公开案例数量不能代表整个医疗市场份额。                                                                        |
| HIPAA/GDPR/CCPA 与高可用 | 官方医疗页面称 PHI 加密、HIPAA 合规、满足 GDPR/CCPA，并宣称 99.999% uptime。                                                | 医疗客户对实时通话可用性、审计和敏感信息处理要求高；通用表单工具需要额外证明。                                    | 具体 BAA（Business Associate Agreement，业务伙伴协议）、安全架构和区域部署需合同/安全文件确认，公开资料不足。 |
| 医疗级 speech-to-text    | 官方资料列出医疗级语音转写，QM Assist 和 Interaction Analytics 可用于质检与分析。                                           | 药名、术语和长对话识别是 contact center 质检与自动化的基础。                                                      | 公开资料未给出统一准确率、语言覆盖或不同口音下的性能数据。                                                    |
| Payer 客户关系           | Talkdesk 同时提供 providers 与 payers 医疗解决方案。                                                                        | 多数 intake 厂商主要服务 provider；Talkdesk 可能同时理解 provider workflow 与 payer member service。              | 关系不等于 payer 会开放实时 API 或承担 provider 侧流程责任。                                                  |

所以：产品路线应优先复用现有 CCaaS、AI agent 和集成能力，并补齐 EHR/PM 回写。

## 9.3 竞争对照

结论：对 Phreesia、Notable 与 Epic 的差异点各不相同。

\[推断\] 对 Phreesia：Talkdesk 的潜在差异是实时电话、routing、agent management 和混合人力；Phreesia 的已证明优势是 check-in、patient payments、访问规模和 EHR 集成。

\[推断\] 对 Notable：Talkdesk 的潜在差异是跨系统 contact center 基础设施和 payer/provider 双侧客户；Notable 的公开定位更偏 EHR-integrated AI workflow。

\[推断\] 对 Epic：Talkdesk 不应试图替代 Epic，而应证明自己能在 Epic 之外统一电话、消息和人工坐席，并把结果写回 Epic；Epic 的优势是系统内原生数据，边界是跨厂商 contact center。

所以：竞争策略应强调跨系统编排和兼容，而不是替代 EHR 或正面复制 Phreesia 全量功能。

# 10 候选方向穷举与筛选

## 10.1 候选池：切分原则、正交自查与穷尽性

结论：候选按信息在谁和谁之间、往哪个方向流切分，共七个流段。

表 10-1 回答：五类角色在信息流中的位置与边界。

|                                        |                                  |                                                                              |                           |                                                                |                                                              |
|----------------------------------------|----------------------------------|------------------------------------------------------------------------------|---------------------------|----------------------------------------------------------------|--------------------------------------------------------------|
| **角色**                               |                                  | **在信息流中的位置**                                                         |                           | **边界说明**                                                   |                                                              |
| 患者/监护人                            |                                  | 向 provider 提交身份、登记、同意、病史和预约请求；接收确认、提醒和补件要求。 |                           | 儿科场景中监护人可代填，但不改变患者→provider 的主流向。       |                                                              |
| 医疗机构                               |                                  | 包含 access center、scheduler、front desk、clinical staff 与 EHR/PM。        |                           | 对外是 provider 侧统一法人；内部 access 与 EHR/PM 的回写另列。 |                                                              |
| payer                                  |                                  | 接收 eligibility/benefits/PA 请求，返回覆盖、限制和审批状态。                |                           | payer member service 属于另一买家，不进入 provider 主表。      |                                                              |
| 外部 referring provider/其他 care site |                                  | 通过 fax、HIE、API 或文档渠道发送/接收 referral、order 和病历。              |                           | 渠道不是候选，外部机构与 provider 之间的方向才是候选。         |                                                              |
| 公共 registry/IIS                      |                                  | 接收免疫等公共卫生回写。                                                     |                           | 只作为儿科疫苗场景变体，不列为独立候选。                       |                                                              |
| **检查对**                             | **差异变量**                     |                                                                              | **自查问题**              |                                                                | **结论**                                                     |
| P1/P2                                  | 方向相反                         |                                                                              | P1 是不是 P2 的一种？     |                                                                | 不是；P1 是患者→provider，P2 是 provider→患者。              |
| P3/P4                                  | 方向相反                         |                                                                              | P3 是不是 P4 的一种？     |                                                                | 不是；P3 是请求提交，P4 是覆盖/状态返回。                    |
| P5/P6                                  | 方向相反                         |                                                                              | P5 是不是 P6 的一种？     |                                                                | 不是；P5 是外部文档进入，P6 是订单/回执外发。                |
| P7/其他                                | 主体边界不同                     |                                                                              | P7 是不是外部候选的一种？ |                                                                | 不是；P7 是 provider 内部 access→EHR/PM 的结构化回写。       |
| 任意外部候选                           | 发送方、接收方或方向至少一项不同 |                                                                              | A 是否可作为 B 的子集？   |                                                                | 不可；若只是同一流程中的子步骤，写入边界说明，不并列成候选。 |

穷尽性自查：就诊前 provider 侧外部链路只有患者↔provider、provider↔payer、外部 provider↔provider 三组，每组各有两个方向，共 6 个外部流段；另有 provider 内部 access→EHR/PM 的结构化回写与异常队列，共 7 个候选。EHR→access 的读取是外发候选的子步骤，不单独形成买家预算；claims/checkout、rooming、急诊、住院不在本报告候选边界内。provider 到检验、影像与药房的订单及结果属于就诊中与诊后流段，按本报告「就诊前」边界排除；provider 到公共 registry 与 IIS 的免疫回写只作为儿科疫苗场景变体，不单列候选。

所以：候选边界由发送方、接收方和方向定义，后续不得再把垂直行业、客户类型或通道与流程候选并列。

**10.1.1 候选清单与发现路径**

表 10-2 回答：七个候选的名称、流向、边界与发现路径。

|          |                                               |                                                 |                                                                                           |                                                                                                                                                                                         |                                        |
|----------|-----------------------------------------------|-------------------------------------------------|-------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------|
| **编号** | **候选名称**                                  | **信息流向**                                    | **边界**                                                                                  | **发现路径**                                                                                                                                                                            | **证据**                               |
| P1       | 患者的·就诊前登记·身份与需求提交流程          | 患者/监护人→provider access/EHR                 | 采集身份、demographics、联系方式、consent、主诉和预约请求；不做 benefits 裁决或库存管理。 | 搜 patient access call volume、new patient registration、portal barriers、LEP intake；看到 B19 电话负担、B37 portal 障碍、B38 LEP/health literacy，再沿电话入口追到注册字段与身份匹配。 | B17、B19、B37、B38、B44、B46、B47      |
| P2       | 医疗机构的·就诊前沟通·确认提醒与补件流程      | provider EHR/access→患者/监护人                 | 发送确认、提醒、缺失信息、就诊指引和 waitlist 通知；不提供临床诊断。                      | 搜 no-show reminders、waitlist、patient engagement、appointment confirmation；看到 B39 no-show 与提醒证据、B22/B23/B24 竞品，再沿消息是否能转化为实际空位追到 P2。                      | B17、B22、B23、B24、B39、B44、B46、B47 |
| P3       | 医疗机构的·就诊前核验/申请·payer 请求提交流程 | provider access/RCM→payer，经 clearinghouse/API | 提交 270、eligibility/benefits 或 PA/278 请求；不决定 payer 是否批准。                    | 搜 270 271 eligibility、prior authorization API、FHIR eligibility request；看到 B04/B05/B08 标准与规则、B42/B43 商业产品，再沿请求提交追到 P3。                                         | B04、B05、B07、B08、B17、B42、B43      |
| P4       | payer 的·就诊前核验/审批·覆盖与状态返回流程   | payer→provider access/RCM                       | 解析 271、FHIR eligibility response 或 PA 状态；不改变 payer 政策。                       | 搜 271 response quality、FHIR eligibility response、PA status API；看到 B06/B08/B42/B43，再沿响应歧义和状态异常追到 P4。                                                                | B06、B07、B08、B17、B42、B43           |
| P5       | 外部医疗机构的·转诊/病历·文档接收分诊流程     | referring provider/fax/HIE→接收 provider        | 接收、识别、分类、路由 referral 和病历文档；不生成临床 note。                             | 搜 medical fax referral、specialty ordering、OCR triage、referral management；看到 B40 集成节省工时、B19 前台负担，再沿未集成文档追到 P5。                                              | B19、B40                               |
| P6       | 医疗机构的·转诊/病历·外部订单与回执流程       | 接收 provider→referring provider/外部 care site | 发送 order、acknowledgment、记录请求并追踪回执；不替代 EHR referral module。              | 搜 specialty order workflow、referral order EHR、care coordination；看到 B40 specialty ordering 与 B27 open API，再沿订单外发和回执追到 P6。                                            | B27、B40                               |
| P7       | 医疗机构的·系统集成·结构化回写与异常队列流程  | access center/agent→EHR/PM                      | 写入结构化字段、保留审计、管理异常队列；不承担对话采集本身。                              | 搜 patient intake EHR write-back、patient matching、audit exception queue；看到 B27 API、B45/B46/B47 回写证据，再沿“采集后是否被使用”追到 P7。                                          | B27、B45、B46、B47                     |

所以：保留的 7 个候选都有公开线索和发现路径；没有发现路径的流段不进入评分。

**10.1.2 场景变体与非可比 track**

儿科疫苗接诊不是独立候选，归属 P1 并调用 P7。其特殊性包括：家长/guardian 代填；VIS（Vaccine Information Statement，疫苗信息声明）acknowledgment；VFC（Vaccines for Children，儿童疫苗项目）eligibility/consent；州 IIS（Immunization Information System，免疫信息系统）强制回写；well-child 高频且疫苗库存、接种记录和就诊流程耦合。B41 显示成熟方案已覆盖核心闭环，因此不进入 provider 主评分。

表 10-3 回答：payer member service 为什么单列、为什么不参与排名。

|                                         |                                                                                                     |                                                                                                             |                         |                                                                        |
|-----------------------------------------|-----------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|-------------------------|------------------------------------------------------------------------|
| **track**                               | **边界**                                                                                            | **发现路径**                                                                                                | **证据**                | **处理**                                                               |
| payer member service AI（member↔payer） | 处理 benefits、claim status、身份验证和 member 查询；买家是 payer operations，不回写 provider EHR。 | 从 B35 payer 市场结构、B28/B29 contact center/AI 能力追到 member service；但未找到足够 payer 专项部署证据。 | B28、B29、B35、B42、B43 | 单列保留为第二波评估；与 provider 侧候选不可直接比较，不参与同表排名。 |

所以：儿科疫苗和 payer member service 均不进入 provider 主表，避免把不同买家、系统边界和成功指标混在一起排名。

## 10.2 正反假设与失败类型

结论：七个候选没有一个拿到正向高或负向低。

**表 10-4 差异点、正向假设与失败类型**

表 10-4 回答：每个候选的可证伪差异点、正向价值与失败类型。

符号说明：①＝技术侧失败（技术本身做不到或不可靠）；②＝市场侧失败（市场已由竞品/既有工具占据、无独立预算或采购方不买单）；①+②＝技术与市场双重失败。该符号只标注主要失败机制类别，具体证据逐条见第 10.2 节各表。

|          |                                                                                                        |                                                                                                                                |                                                                     |
|----------|--------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------|
| **候选** | **差异点陈述（一句话，可被证伪）**                                                                     | **正向假设：价值 · 谁买单 · 买单理由**                                                                                         | **失败类型**                                                        |
| P1       | 中型集团的电话登记能在一次通话内完成并把结构化字段写进 EHR，字段准确率高于前台手工录入                 | 价值是可审计的人工分钟减少与完整记录；patient access、外包或 IT 预算买单；理由是电话量集中且登记错误直接进入 claim（B19、B48） | ② 技术完全可行但市场不买：Artera 已于 2026-11 交付同类闭环（B46）   |
| P2       | 把提醒从「发出消息」改成「填回空位」，能把 no-show 损失转成可计价收益                                  | 价值是恢复的预约时段；patient access 预算买单；理由是空置时段有明确机会成本（B39）                                             | ② 提醒已是 EHR 与患者平台标配（B22、B23、B24、B27）                 |
| P3       | 通话内并行提交 eligibility 与 PA 请求，能把核验从小时级压到分钟级，且不改变客户既有 clearinghouse 合同 | 价值是减少 RCM 人工与提交延迟；RCM 预算买单；理由是 83% 机构称急需更快的保险核验（B48）                                        | ② 交易层由 Availity、Waystar 等网络方拥有（B42、B43）               |
| P4       | 把 271 与 PA 返回解析成可执行任务，能减少 RCM 异常返工                                                 | 价值是异常处理工时与可预防 denial；RCM 买单；理由是 56% 机构称患者信息错误是拒付主因（B48）                                    | ② 解析与异常队列已含在 RCM 套件内（B42、B43）                       |
| P5       | 传真文档的识别与路由可由 AI 替代人工分拣，错误率低于现状                                               | 价值是前台分拣与归档工时；patient access 或文档外包预算买单；理由是 B19 的前台负担与 B40 的集成工时                            | ①+② 低质传真与手写 OCR 不稳（技术），且文档处理已由外包承接（市场） |
| P6       | 专科订单外发与回执追踪可由第三方统一编排，客户愿意为此单独付费                                         | 价值是转诊延迟与追踪工时；care coordination 或 IT 买单；理由是 B40 显示集成可释放专科订单工时                                  | ② EHR 订单模块已覆盖，无独立预算（B27）                             |
| P7       | 结构化回写加异常队列能减少重复录入，且不需要逐客户定制                                                 | 价值是重复录入与 patient matching 错误；IT、patient access 或 RCM 买单；理由是 B45、B46 显示竞品已把写入做成卖点               | ② 技术上可行，但集成被记为 IT 成本，无业务预算（B17、B45）          |

**表 10-5 负向假设：五个角度逐条失败机制**

表 10-5 回答：每个候选在五个角度上的具体失败机制。

|          |            |                                                                                                                                                                                                                    |                                                 |
|----------|------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------|
| **候选** | **角度**   | **具体失败机制**                                                                                                                                                                                                   | **证据**                                        |
| P1       | 市场       | 中型集团把「患者填表」算进 patient portal 的既有合同，不单列预算科目；B17 只证明 patient access 是优先议题，没有证明登记采集单独有预算                                                                             | B17、B48（间接）；预算科目本身未找到证据        |
| P1       | 用户       | 前台已形成「电话问一遍、系统录一遍」的熟练路径；语音 agent 若不能在同一通话内完成字段写入，前台会再问一遍，形成双录，节省归零                                                                                      | 未找到证据（需客户现场观察）                    |
| P1       | 产品       | 患者自述字段未经 clinician 确认就写入 EHR，责任归属不清；机构要求可追溯「谁说的、何时说的」，否则宁可不用                                                                                                          | B37（间接：患者对 portal 的信任与使用障碍）     |
| P1       | 竞品与渠道 | Artera Intake 已声明 pre-visit intake 支持 text、voice、web 并直接写入 supported EHR，缺口进 Intake Hub，客户含 FQHC 与专科；Phreesia VoiceAI 已做来电分诊与文档；Clearwave 已把 voice AI 与 eligibility、回写打包 | B44、B45、B46、B47（直接）                      |
| P1       | 技术       | 真实通话（背景噪音、口音、家属代填）下的字段抽取与 patient matching 准确率未达写入阈值                                                                                                                             | 未找到准确率证据（B37、B38 只证明障碍存在）     |
| P2       | 市场       | no-show 损失已被 EHR 与患者平台的提醒功能视为已解决项，客户不再单列预算                                                                                                                                            | B39（间接：提醒有效即证明收益已被现有工具拿到） |
| P2       | 用户       | 复杂个案（改约叠加禁食、备血、术前指导）无人兜底，护士不信任自动改约                                                                                                                                               | 未找到证据                                      |
| P2       | 产品       | 消息触达与「恢复空位」之间无法归因，按消息量计费时价值不可审计                                                                                                                                                     | 未找到证据                                      |
| P2       | 竞品与渠道 | Luma、Artera、Phreesia 与 EHR native 已覆盖提醒与改约，采购方偏好与 EHR 同厂                                                                                                                                       | B22、B23、B24、B27（直接）                      |
| P2       | 技术       | 需读取 slot rules 与 availability 才能把回复转成改约，跨 PM 的排班 API 不一致                                                                                                                                      | B27（部分：有 open API，未证明排班写入）        |
| P3       | 市场       | 请求提交被视为 clearinghouse 合同内功能，不另立软件预算                                                                                                                                                            | B42、B43（直接）                                |
| P3       | 用户       | RCM 团队不愿把交易提交移出既有工作流，怕丢审计链与对账口径                                                                                                                                                         | 未找到证据                                      |
| P3       | 产品       | 只做「提交」不做「裁决」，客户视为中间层，出错时责任边界不清                                                                                                                                                       | B08（部分：规则要求 API，未规定责任归属）       |
| P3       | 竞品与渠道 | Availity 覆盖 300 万 provider、年 130 亿笔交易、1.7 亿 covered lives，且是 payer 出资的 provider portal；Waystar 已提供 PA 套件                                                                                    | B42、B43（直接，渠道锁死）                      |
| P3       | 技术       | payer 接口覆盖率与 271、278 语义不一致，需逐 payer 映射                                                                                                                                                            | B07、B08（部分）                                |
| P4       | 市场       | 响应解析被视为 RCM 套件内的状态模块，独立付费意愿低                                                                                                                                                                | B43（直接）                                     |
| P4       | 用户       | 异常队列落到前台与护士，但他们无权改 payer 状态，队列变成新的积压                                                                                                                                                  | 未找到证据                                      |
| P4       | 产品       | 271 返回 active 但服务不在覆盖期，产品无法给出「没问题」的确定结论，销售承诺兑现不了                                                                                                                               | B06、B08（部分）                                |
| P4       | 竞品与渠道 | Availity 与 Waystar 已有 authorization dashboard 与异常队列                                                                                                                                                        | B42、B43（直接）                                |
| P4       | 技术       | AAA 错误码、超时与非标准响应导致解析失败率不可控                                                                                                                                                                   | B07（部分）                                     |
| P5       | 市场       | 传真处理被当成 release of information 与文档外包，预算在服务费科目，不在软件                                                                                                                                       | 未找到证据                                      |
| P5       | 用户       | 临床人员不信任 OCR 分类结果，仍逐份人工核对，节省归零                                                                                                                                                              | 未找到证据                                      |
| P5       | 产品       | 文档路由错误导致漏诊或延误，责任风险高于节省                                                                                                                                                                       | 未找到证据                                      |
| P5       | 竞品与渠道 | EHR document module 与专业 fax、OCR 厂商已覆盖，Talkdesk 需伙伴且难主导销售                                                                                                                                        | B27（部分）；直接厂商证据未找到                 |
| P5       | 技术       | 低质传真、手写与多模板导致 OCR 不稳定，且需创建 EHR task 才算闭环                                                                                                                                                  | 未找到准确率证据                                |
| P6       | 市场       | 外发订单量小，且 EHR 已含订单模块，客户不认为需要第三方                                                                                                                                                            | B27（间接）                                     |
| P6       | 用户       | 员工已适应 EHR 内转诊流程，额外系统等于多一道手续                                                                                                                                                                  | 未找到证据                                      |
| P6       | 产品       | 回执状态不闭环时产品价值无法证明，客户只看到多一个入口                                                                                                                                                             | 未找到证据                                      |
| P6       | 竞品与渠道 | EHR referral 与 ordering 模块、HIE 已覆盖，Talkdesk 无临床 ordering 渠道                                                                                                                                           | B27（部分）                                     |
| P6       | 技术       | 外部 API 与传真回执不稳定，无法形成状态闭环                                                                                                                                                                        | 未找到证据                                      |
| P7       | 市场       | 集成被记为 IT 成本，业务侧没有对应预算科目                                                                                                                                                                         | B17（间接：优先级在 access 与 RCM，不在集成）   |
| P7       | 用户       | 员工担心自动回写覆盖人工修正，出现「这条是谁改的」争议                                                                                                                                                             | 未找到证据                                      |
| P7       | 产品       | 字段级权限与审计要求使「免定制」不成立，每个客户仍要单独配字段映射                                                                                                                                                 | B01（间接：HIPAA 审计要求）                     |
| P7       | 竞品与渠道 | Phreesia、Artera、Clearwave 已把「写入 supported EHR」做成卖点，EHR 厂商自身也在做                                                                                                                                 | B45、B46、B47、B27（直接）                      |
| P7       | 技术       | EHR 不可写、字段权限受限、patient matching 阈值不达标                                                                                                                                                              | B27（部分）；matching 错误率未找到证据          |

**表 10-6 双确定性：正向与负向分开评级**

表 10-6 回答：正向与负向确定性各是多少、依据是哪几条证据。

|          |                |                                                                                                                              |                |                                                                                                 |
|----------|----------------|------------------------------------------------------------------------------------------------------------------------------|----------------|-------------------------------------------------------------------------------------------------|
| **候选** | **正向确定性** | **正向评级依据**                                                                                                             | **负向确定性** | **负向最可能机制与依据**                                                                        |
| P1       | 中             | B17 优先级、B19 电话量、B48 的 48% 与 56%、B37 portal 障碍：四个来源互证价值存在，但全部是行业调研与厂商材料，无客户一手验证 | 中             | 竞品与渠道：B44 至 B47 四家厂商互证能力已存在，全为 E3 厂商材料，未取得客户侧部署验证，故不给高 |
| P2       | 低             | 只有 B39 一条效果证据，且它证明的是现有提醒工具已经有效，不能证明新增付费                                                    | 高             | 竞品与渠道：B22、B23、B24、B27 四个独立来源指向提醒已被捆绑，采购方偏好同厂                     |
| P3       | 中             | B48 的 83% 急需更快核验、B17 的 RCM 64% 优先级，两项互证需求存在，但都不是付费证据                                           | 高             | 竞品与渠道：B42 的 1.7 亿 covered lives 与 payer 出资模式、B43 的 PA 套件，渠道锁死             |
| P4       | 中             | 与 P3 同源，价值来自异常返工与拒付，缺少独立付费证据                                                                         | 高             | 竞品与渠道：B42、B43 已有 dashboard 与异常队列                                                  |
| P5       | 低             | 只有 B19 前台负担与 B40 集成工时两条间接证据，无传真场景的客户侧数据                                                         | 中             | 竞品与渠道与市场：B27 间接指向 EHR 文档模块已覆盖；直接厂商证据未找到                           |
| P6       | 低             | 只有 B40、B27 的间接证据，未见任何客户为外发订单单独付费的证据                                                               | 中             | 市场：EHR 订单模块已含该功能，无独立预算科目                                                    |
| P7       | 中             | B45、B46 显示竞品把结构化写入当作卖点，等于间接证明该能力有价；B40 提供工时量级                                              | 中             | 竞品与渠道：B45、B46、B47 直接显示写入已商品化，且无 Talkdesk 公开 write-back 部署证据          |

所以：七个候选里没有一个拿到「正向高」，也没有一个拿到「负向低」——这说明现有证据足以排除一部分候选，但不足以支持任何一个下注。下一步不是继续找支持证据，而是用 POC 把 P1 的正向从「中」推到「高」，或把它的负向从「中」推到「高」。

## 10.3 kill test 记录

结论：四个候选的 kill test 已执行，两个完全没跑。

只写「最快 kill test 是什么」，没写「跑了没有」，等于把待办当成了结论。本报告把每个候选的 kill test 分成三种状态：已执行（桌面级复核公开原文）、部分执行（只确认了前提，未确认阈值）、未执行（写明为什么不能执行）。桌面级执行只能杀死「公开材料已经否定」的假设，杀不死「需要客户数据才能判断」的假设，这个边界必须写清。

**表 10-7 kill test 执行状态**

表 10-7 回答：每个候选的 kill test 是否已执行、结果如何、未执行为什么。

|          |                                                          |                                      |                                                                                                                                                                                                                                                                                                                                                                                            |                                                                                                                           |
|----------|----------------------------------------------------------|--------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------|
| **候选** | **最快 kill test**                                       | **是否已执行**                       | **执行结果**                                                                                                                                                                                                                                                                                                                                                                               | **若未执行，为什么不能执行**                                                                                              |
| P1       | 找「已有厂商在同一通话里完成登记字段结构化写入」的证据   | 已执行（桌面级，复核 B44、B46 原文） | 未杀死，但差异化被削弱。Artera Intake（2026-11-19）明确支持 text、voice、web 采集并直接写入 supported EHR，缺口进 Intake Hub，客户含 FQHC 与专科（B46）；Phreesia VoiceAI（2025-09-02）覆盖来电意图分诊与文档，公开材料只写「with supported EMRs」的交互记录，未声明完成登记字段写入或保险核验（B44）。电话入口已被 intake 厂商占据，Talkdesk 的差异只剩跨 EHR 与集中 access center 的编排 | 不适用                                                                                                                    |
| P2       | 找「提醒与改约已被 EHR 或患者平台免费包含」的证据        | 已执行（桌面级）                     | 未杀死，但独立价值不成立。Luma、Artera、Phreesia 与 EHR native 均提供提醒与改约（B22、B23、B24、B27）；B39 证明提醒有效，等于证明现有工具已能拿到该收益                                                                                                                                                                                                                                    | 不适用                                                                                                                    |
| P3       | 找「clearinghouse 已提供实时多 payer 提交」的证据        | 已执行（桌面级，复核 B42 原文）      | 部分杀死。Availity 明确写「Verify patient eligibility and benefits in real-time」，网络覆盖 300 万 provider、年 130 亿笔交易、1.7 亿 covered lives，且是 payer 出资的 portal（B42）；Waystar 提供 PA 套件（B43）。交易层不能作为产品差异，只能做通话内编排                                                                                                                                 | 不适用                                                                                                                    |
| P4       | 找「响应解析与异常队列已在 RCM 套件内」的证据            | 已执行（桌面级，复核 B42 原文）      | 部分杀死。Availity 的 authorization dashboard 与 Waystar 的 denial 自动化已覆盖状态跟踪与异常队列（B42、B43）                                                                                                                                                                                                                                                                              | 不适用                                                                                                                    |
| P5       | 用 50 至 100 份真实传真测 OCR 分类准确率与 EHR task 创建 | 未执行                               | 无结果                                                                                                                                                                                                                                                                                                                                                                                     | 需要客户文档样本、EHR task 接口权限与 BAA，公开资料无法替代；只有 B19、B40 的间接工时证据，无法判断准确率是否越过可用阈值 |
| P6       | 选 1 至 2 条专科转诊路径测订单外发与回执                 | 未执行                               | 无结果                                                                                                                                                                                                                                                                                                                                                                                     | 需要客户实际转诊路径与合作方接口，无公开数据集，也无法在无客户情况下构造回执链路                                          |
| P7       | 在 sandbox 里做一次字段级回写，测匹配率与异常队列        | 部分执行                             | 只确认前提。B27 证明 Epic 有 open API 与 FHIR 资源，但未核实 intake 字段的写入权限、matching 阈值与审计要求                                                                                                                                                                                                                                                                                | sandbox 需客户环境与 BAA，只能确认接口存在，权限与阈值未确认                                                              |

所以：四个候选的 kill test 已经在桌面层面跑过，结果是 P3、P4 被部分杀死，P1 未被杀死但差异化不成立，P2 独立价值被否；P5、P6 完全没跑，P7 只跑到前提。凡是「未执行」的候选，不得给可下注结论。

## 10.4 同口径打分

结论：P1 仍第一，但与第二名的差距只剩 0.20。

权重设定：痛点 25%，判断流程改变是否真实；预算 25%，确认是否有预算科目；竞争空白 20%，识别真实空白而非做不通的场景；Talkdesk 可赢 20%，检验渠道、客户关系或差异化能力；6 个月交付 10%，控制短期集成风险。公式：加权分 = 痛点×25% + 预算×25% + 竞争空白×20% + Talkdesk 可赢×20% + 6 个月交付×10%。

问题不在算术，在「可赢」这一项没有判定标准：分数是按「有语音、有 IVR、有 Agent Workspace、有医疗客户」给的，属于能力清单，不是竞争力证据。本节先定五档锚点，再按锚点逐档核定。

**表 10-8 Talkdesk 可赢性五档判定标准**

表 10-8 回答：Talkdesk 可赢性五档的判定标准与证据要求。

|          |                                                                |                                        |                                                                       |
|----------|----------------------------------------------------------------|----------------------------------------|-----------------------------------------------------------------------|
| **分值** | **判定标准**                                                   | **需要的证据类型**                     | **达到该档的候选**                                                    |
| 5        | 该流段有具名客户部署，且客户把该流段的量交给 Talkdesk          | 客户案例明确写出该流段动作与可引用结果 | 无                                                                    |
| 4        | 该流段的相邻动作由 Talkdesk 承接，且客户把该流段入口交给我们   | 客户案例写出入口归属并覆盖该流段       | 无。B31、B32 只写到 contact center 合并与通话处理，未写到登记字段采集 |
| 3        | 只有能力清单（voice、IVR、Agent Workspace、CXA）与客户类型重合 | 厂商材料                               | P1                                                                    |
| 2        | 有能力，但该流段被渠道方或既有合同锁定，且有反证               | 竞品产品页或渠道合同证据               | P2、P3、P4、P5、P6、P7                                                |
| 1        | 既无能力也无通道                                               | —                                      | 无                                                                    |

**表 10-9 可赢性判定依据**

表 10-9 回答：各候选可赢性的判定理由与支撑证据。

|            |          |                                                                                                                                              |                                                |
|------------|----------|----------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------|
| **候选**   | **分值** | **判定理由**                                                                                                                                 | **支撑或缺失的证据**                           |
| P1         | 3        | 只有能力清单（voice、IVR、Agent Workspace、CXA）与客户类型重合；客户案例只证明 contact center 与通话处理归属，未证明登记字段的采集与写入归属 | 缺：客户案例中「登记与核验」动作归属；B31、B32 |
| P2         | 2        | 消息通道是既有能力，但提醒与改约已被 EHR、患者平台与 intake 厂商覆盖，采购方偏好同厂                                                         | B22、B23、B24、B27                             |
| P5         | 2        | 无 OCR 与文档处理能力，需伙伴；EHR document module 已覆盖同类流程                                                                            | B27；伙伴能力证据未找到                        |
| P7         | 2        | 有集成与 API 能力，但无公开 write-back 部署证据，竞品已把写入做成卖点                                                                        | B45、B46、B47、B27                             |
| P3、P4、P6 | 2        | 维持。2 分本身由渠道锁定证据支撑，不属于能力清单得分                                                                                         | B42、B43、B27                                  |

**表 10-10 同口径打分与结论**

表 10-10 回答：七个候选的五维得分、加权分与结论。

|          |              |              |                  |              |                    |            |                |                |                                |
|----------|--------------|--------------|------------------|--------------|--------------------|------------|----------------|----------------|--------------------------------|
| **候选** | **痛点 25%** | **预算 25%** | **竞争空白 20%** | **可赢 20%** | **6 个月交付 10%** | **加权分** | **正向确定性** | **负向确定性** | **结论**                       |
| P1       | 4            | 4            | 2                | 3            | 3                  | 3.30       | 中             | 中             | 需验证                         |
| P2       | 4            | 3            | 2                | 2            | 4                  | 2.95       | 低             | 高             | 应放弃独立立项                 |
| P3       | 4            | 4            | 2                | 2            | 3                  | 3.10       | 中             | 高             | 应放弃独立立项，并入 P1 子任务 |
| P4       | 4            | 4            | 2                | 2            | 3                  | 3.10       | 中             | 高             | 应放弃独立立项，并入 P3 解析层 |
| P5       | 3            | 3            | 2                | 2            | 3                  | 2.60       | 低             | 中             | 应放弃                         |
| P6       | 3            | 3            | 2                | 2            | 2                  | 2.50       | 低             | 中             | 应放弃                         |
| P7       | 4            | 4            | 2                | 2            | 2                  | 3.00       | 中             | 中             | 需验证（随 P1，不独立立项）    |

注：按信息流切分后，七个候选的竞争空白全部为 2 分，未发现任何无人占据的流段。这不是打分失误，是本次切分的结论。

**表 10-11 加权分逐行验算**

表 10-11 回答：每一行的代入算式与加权分是否一致。

|          |                                                                          |            |
|----------|--------------------------------------------------------------------------|------------|
| **候选** | **完整代入算式**                                                         | **加权分** |
| P1       | 4×25% + 4×25% + 2×20% + 3×20% + 3×10% = 1.00 + 1.00 + 0.40 + 0.60 + 0.30 | 3.30       |
| P2       | 4×25% + 3×25% + 2×20% + 2×20% + 4×10% = 1.00 + 0.75 + 0.40 + 0.40 + 0.40 | 2.95       |
| P3       | 4×25% + 4×25% + 2×20% + 2×20% + 3×10% = 1.00 + 1.00 + 0.40 + 0.40 + 0.30 | 3.10       |
| P4       | 4×25% + 4×25% + 2×20% + 2×20% + 3×10% = 1.00 + 1.00 + 0.40 + 0.40 + 0.30 | 3.10       |
| P5       | 3×25% + 3×25% + 2×20% + 2×20% + 3×10% = 0.75 + 0.75 + 0.40 + 0.40 + 0.30 | 2.60       |
| P6       | 3×25% + 3×25% + 2×20% + 2×20% + 2×10% = 0.75 + 0.75 + 0.40 + 0.40 + 0.20 | 2.50       |
| P7       | 4×25% + 4×25% + 2×20% + 2×20% + 2×10% = 1.00 + 1.00 + 0.40 + 0.40 + 0.20 | 3.00       |

敏感性说明：情景数取 5 个维度乘 2 个方向共 10 个，每项权重单独上下调 5 个百分点，差额由其余四项等额分摊，总权重保持 100%。按 10 个情景复算，P1 全部排名第一，领先 P3、P4 的最小差为 0.15（痛点权重加 5 个百分点时 3.225 对 3.0375），最大差为 0.35（竞争空白权重减 5 个百分点时 3.375 对 3.0375）。但领先并不稳固：若 P1 的可赢性再降一档（3 降到 2），P1 得 3.10，与 P3、P4 并列第一。

所以：第一名没变，但第一名与第二名的差距从 0.30 缩小到 0.20，而且这 0.20 全部来自「电话入口归属」这一个尚未被客户案例证实的判断。POC 之前，P1 与 P3、P4 实际处于同一档。

## 10.5 结论

结论：P1 需验证，P3 与 P4 并入 P1，其余应放弃独立立项。

先把规则摆出来，再逐条套，避免结论反推规则。

**表 10-12 结论规则与命中情况**

表 10-12 回答：三条结论规则各自命中哪些候选。

|                                                                                                         |                    |                            |
|---------------------------------------------------------------------------------------------------------|--------------------|----------------------------|
| **规则**                                                                                                | **判定条件**       | **命中**                   |
| 正向高、负向低 → 可下注，但必须列出未知风险                                                             | 正向=高 且 负向=低 | 无                         |
| 正向高、负向也高 → 能绕开或用小实验分辨则需验证；不可规避（法规禁止、渠道锁死、客户明确不付费）则应放弃 | 正向=高 且 负向=高 | 无候选达到正向高           |
| 正向低 → 应放弃，不论负向高低                                                                           | 正向=低            | P2、P5、P6                 |
| 规则未覆盖：正向中、负向高 → 按「失败机制能否规避」判定                                                 | 正向=中 且 负向=高 | P3、P4：渠道锁死，不可规避 |
| 规则未覆盖：正向中、负向中 → 按「能否用小实验分辨」判定                                                 | 正向=中 且 负向=中 | P1、P7：可在 8 周内测出    |

**表 10-13 逐候选结论与下一步动作**

表 10-13 回答：每个候选的规则判定、结论与下一步最小动作。

|          |          |          |                          |                           |                                                                                                 |
|----------|----------|----------|--------------------------|---------------------------|-------------------------------------------------------------------------------------------------|
| **候选** | **正向** | **负向** | **规则命中**             | **结论**                  | **下一步最小动作**                                                                              |
| P1       | 中       | 中       | 正向中、负向中           | 需验证                    | 8 周 POC：影子模式接 1 个中型集团 access center，测自动化完成率、字段准确率、转人工率与人工分钟 |
| P2       | 低       | 高       | 正向低                   | 应放弃独立立项            | 不立项；若 P1 的 POC 需要失败降级通道，复用 P1 的消息模板，不单独做产品                         |
| P3       | 中       | 高       | 正向中、负向高，渠道锁死 | 应放弃独立立项            | 作为 P1 的通话内子任务，调用客户既有 clearinghouse API，不自建交易网络                          |
| P4       | 中       | 高       | 正向中、负向高，渠道锁死 | 应放弃独立立项            | 作为 P3 子任务的解析层，只做异常分类与提示，不做状态权威                                        |
| P5       | 低       | 中       | 正向低                   | 应放弃                    | 不投入；取得客户传真量与 OCR 准确率样本后再评                                                   |
| P6       | 低       | 中       | 正向低                   | 应放弃                    | 不投入；留给 EHR 与 HIE 路线                                                                    |
| P7       | 中       | 中       | 正向中、负向中           | 需验证，随 P1，不独立立项 | 与 P1 同一个 POC：字段级回写加异常队列，测匹配率与补录分钟                                      |

所以：剩下的是一个可验证的问题——中型集团是否愿意把「电话登记 + 保险核验 + 回写」整段交给 Talkdesk，而不是分给 Phreesia、Artera 与 Availity。这个问题只能用 POC 回答，用打分表回答不了。

# 12 Invest Scope

## 12.1 推荐 wedge 与 Scope 边界

结论：第一个 wedge 是语音 registration、eligibility 异常处理与受控回写。

\[推荐\] 为中型 ambulatory 集团、MSO、FQHC 提供语音 registration + eligibility 异常处理 + EHR/PM write-back 的最小闭环。

表 12-1 回答：做、不做、以后可能做与永远不做的边界。

|                                                                                                             |                                                             |                                                            |                                                                |
|-------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------|------------------------------------------------------------|----------------------------------------------------------------|
| 做                                                                                                          | 不做                                                        | 以后可能做                                                 | 永远不做                                                       |
| 来电身份识别、demographics/insurance 采集、270/271 或 FHIR eligibility、异常转人工、审计、受控 write-back。 | 诊断、治疗建议、claim 支付承诺、完整 EHR 替换、全渠道平台。 | PA、fax/referral、payer member service、no-show 容量管理。 | 不透明医疗建议、绕过 HCP 的时间敏感 triage、无审计自动化决策。 |

所以：第一个 wedge 必须窄到一个工程团队 6 个月内可交付，且每个输出都能审计。

## 12.2 最小闭环与第一个客户画像

结论：最小闭环的输入、处理、输出与回写都已定义。

\[模型\] 输入：患者语音、member ID、DOB、payer、appointment；处理：对话理解、身份匹配、并行 eligibility、异常分类；输出：患者可理解结果、坐席摘要、异常队列；回写：EHR/PM 结构化字段；反馈：QA、错误码、人工修正回流。

表 12-2 回答：第一个 POC 客户必须满足哪些条件。

|            |                                                         |
|------------|---------------------------------------------------------|
| 客户画像项 | 要求                                                    |
| 机构类型   | 多地点中型 ambulatory 集团、MSO 或 FQHC                 |
| 规模       | 年数万到数十万 visits，已有集中 access center           |
| 现有系统   | EHR/PM、clearinghouse、contact center、billing system   |
| 当前痛点   | 电话高峰、未接来电、eligibility/PA 返工、前台重复录入   |
| 合作意愿   | 愿意提供脱敏基线、开放 sandbox/受控接口并指定业务 owner |

所以：没有集中电话量、没有业务 owner 或没有可写接口的客户，不适合作为第一个 POC。

## 12.3 投资决策记分卡

结论：五维记分卡合计 3.30，落在有条件投区间。

表 12-3 回答：五维记分卡的权重、得分与合计。

|                 |                                                             |      |      |        |
|-----------------|-------------------------------------------------------------|------|------|--------|
| 维度            | 判断内容                                                    | 权重 | 得分 | 加权分 |
| 痛点            | 流程改变是否真实：电话登记与核验是高频入口，B19 与 B48 互证 | 25%  | 4    | 1.00   |
| 预算            | patient access、外包与 IT 预算存在，但未证明单列            | 25%  | 4    | 1.00   |
| 竞争空白        | 七个候选全部为 2 分，未发现无人占据的流段                   | 20%  | 2    | 0.40   |
| Talkdesk 可赢性 | 只有电话入口归属，无登记与核验动作归属                      | 20%  | 3    | 0.60   |
| 6 个月交付      | 集成与异常处理是主要风险                                    | 10%  | 3    | 0.30   |
| 合计            |                                                             | 100% |      | 3.30   |

所以：3.30 落在 3.0–3.9 区间，结论是有条件 Go：先 POC，达标后再产品化。

## 12.4 资源、机会成本与三档情景

结论：资源分三档释放，POC 达标前不按激进情景配置。

\[资源\] 8 周 POC：1 PM、1 解决方案架构、2–3 工程、1 QA、兼职 Subject Matter Expert（SME，领域专家）；6 个月闭环：4–6 工程、1 设计、1 QA、1 SME、售前支持。内部成本数量级约 70 万–120 万美元。

\[机会成本\] 同一团队更稳妥的替代用途是强化通用 CXA/contact center 能力或 payer member service；医疗垂直 wedge 的机会成本是横向产品迭代被推迟。

表 12-4 回答：保守、中性、激进三档情景的前提、结果与资源。

|      |                              |                                   |               |            |
|------|------------------------------|-----------------------------------|---------------|------------|
| 情景 | 前提假设                     | 12个月结果                        | 资源          | 是否继续   |
| 保守 | 接口慢、客户定制多、完成率低 | 2 个 paid pilot，ARR 约 0.5M 美元 | 最小 POC 团队 | 不达标则停 |
| 中性 | POC 达标，4 个生产客户       | ARR 约 1.05M 美元                 | 6–8 人团队    | 继续产品化 |
| 激进 | 渠道联合销售，8 个生产客户   | ARR 约 2.0M 美元                  | 8–10 人团队   | 加快扩展   |

所以：资源投入应分阶段释放，不能在 POC 达标前按激进情景配置团队。

## 12.5 No-Go 条件

结论：五条 No-Go 条件任一触发即停止产品化。

8 周 successful automation rate 低于 40%。

eligibility first-pass response 低于 85%，或关键错误率高于 2%。

EHR/PM write-back 仍需超过 30% 客户定制，或无法形成审计记录。

目标 ACV 低于 75,000 美元，无法覆盖客户成功和集成成本。

12 个月内没有可复制的第二个客户或渠道伙伴。

所以：任一核心条件触发，应停止产品化，只保留可复用的 contact center/CXA 能力。

# 14 三个最小验证实验

表 14-1 回答：三个最小验证实验各自验证什么、成功与失败判据是什么。

|                                        |                                                      |                                                                            |                                                         |                                |
|----------------------------------------|------------------------------------------------------|----------------------------------------------------------------------------|---------------------------------------------------------|--------------------------------|
| 实验                                   | 验证假设                                             | 做法                                                                       | 成功判据/周期                                           | 失败判据                       |
| E1 语音 registration + eligibility POC | 验证电话入口是否能减少人工处理和异常返工。           | 2 个站点、真实来电影子模式后低风险 live；记录完成率、错误率、AHT、转人工。 | 8 周：完成率≥50%，first-pass≥90%，AHT 降至 5.5 分钟。   | 完成率\<40% 或错误率\>2%。     |
| E2 EHR/PM write-back 审计              | 验证系统能否把结构化结果写回而不是只生成摘要。       | sandbox 接口、受控字段、双人核对和审计 ID；先写低风险行政字段。            | 6 周：字段准确率≥98%，人工补录减少≥25%。                | 接口不可写或需大量定制。       |
| E3 异常/降级随机测试                   | 验证 payer 超时、LEP、身份不匹配等失败场景是否可控。 | 注入模拟超时、AAA、错误 member ID、多语言任务；观察 fallback 和队列。      | 4 周：失败可解释率 100%，无静默失败，患者二次沟通减少。 | 患者被沉默等待或错误信息误导。 |

所以：三个实验分别验证对话、回写和失败控制；任何一项失败都足以阻止扩大投入。

# 附录 B 证据来源清单

## B.1 字段定义：T 与 E 是两个独立维度

结论：T 与 E 是两个独立维度，不能互相替代。

\[事实\] T1/T2/T3 表示时效：T1 ≤12 个月；T2 ≤3 年；T3 可更早但需证明未被取代。

\[事实\] E1/E2/E3 表示证据等级：E1 为监管/官方/SEC/peer-reviewed；E2 为专业协会、行业组织、系统综述或方法可审查的研究；E3 为厂商材料、客户案例、媒体或专家观点。

表 B-1 回答：每条证据的来源、时效档、证据等级与支撑结论。

|      |                                                               |     |                    |           |                      |       |                                                                                                                                                                                                                                                      |            |                                                                                                                              |                    |
|------|---------------------------------------------------------------|-----|--------------------|-----------|----------------------|-------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------|------------------------------------------------------------------------------------------------------------------------------|--------------------|
| 编号 | 来源                                                          | T   | 发布日             | 数据年    | 生效年               | E     | 链接                                                                                                                                                                                                                                                 | 访问日     | 支撑结论                                                                                                                     | 有效期至           |
| B01  | HHS HIPAA Privacy Rule                                        | T1  | 未标注             | 未标注    | 现行有效             | E1    | https://www.hhs.gov/hipaa/for-professionals/privacy/index.html                                                                                                                                                                                       | 2026-12-13 | PHI、隐私与合规边界                                                                                                          | 2027-12-13         |
| B02  | HHS Section 1557                                              | T1  | 未标注             | 未标注    | 现行有效             | E1    | https://www.hhs.gov/civil-rights/for-individuals/section-1557/index.html                                                                                                                                                                             | 2026-12-13 | 反歧视与语言可及性                                                                                                           | 2027-12-13         |
| B03  | HHS LEP Guidance                                              | T1  | 未标注             | 未标注    | 现行有效             | E1    | https://www.hhs.gov/civil-rights/for-individuals/special-topics/limited-english-proficiency/index.html                                                                                                                                               | 2026-12-13 | LEP 语言服务                                                                                                                 | 2027-12-13         |
| B04  | CMS 270/271 Transaction Page                                  | T1  | 未标注             | 未标注    | 现行有效             | E1    | https://www.cms.gov/priorities/key-initiatives/burden-reduction/administrative-simplification/transactions/health-plan-eligibility-benefit-inquiry-response                                                                                          | 2026-12-13 | 270/271 标准交易                                                                                                             | 2027-12-13         |
| B05  | HL7 FHIR CoverageEligibilityRequest                           | T3  | 未标注             | 未标注    | FHIR 现行标准        | E1    | https://hl7.org/fhir/R4/coverageeligibilityrequest.html                                                                                                                                                                                              | 2026-12-13 | FHIR eligibility 资源                                                                                                        | 标准版本更新时复核 |
| B06  | HL7 FHIR CoverageEligibilityResponse                          | T3  | 未标注             | 未标注    | FHIR 现行标准        | E1    | https://hl7.org/fhir/R4/coverageeligibilityresponse.html                                                                                                                                                                                             | 2026-12-13 | FHIR eligibility 响应                                                                                                        | 标准版本更新时复核 |
| B07  | CAQH CORE                                                     | T2  | 未标注             | 未标注    | 现行运营规则         | E2    | https://www.caqh.org/core                                                                                                                                                                                                                            | 2026-12-13 | 电子交易运营规则                                                                                                             | 2028-12-13         |
| B08  | CMS Interoperability and PA Final Rule                        | T1  | 2024-05-13         | 2024–2027 | 2026/2027 分阶段生效 | E1    | https://www.cms.gov/regulations-and-guidance/regulations-guidance-documents/cms-interoperability-and-prior-authorization-final-rule                                                                                                                  | 2026-12-13 | PA API 与信息交换                                                                                                            | 2027 规则发布后    |
| B09  | Federal Register ONC 2026 Rule                                | T1  | 2026-10-28         | 2026      | 2026 规则            | E1    | https://www.federalregister.gov/documents/2026/10/28/2026-21943/health-data-technology-and-interoperability-onc-deregulatory-actions-to-unleash-prosperity                                                                                           | 2026-12-13 | ONC 认证与 information blocking                                                                                              | 2027-12-13         |
| B10  | ONC Certified Health IT Playbook                              | T1  | 未标注             | 未标注    | 现行有效             | E1    | https://playbook.healthit.gov/playbook/certified-health-it/                                                                                                                                                                                          | 2026-12-13 | 认证 HIT 与 EHI 流程                                                                                                         | 2027-12-13         |
| B11  | FDA/HHS CDS Final Guidance                                    | T1  | 2025（未标注月日） | 2025      | 2025 final guidance  | E1    | https://www.hhs.gov/guidance/sites/default/files/hhs-guidance-documents/FDA/Guidance-Clinical-Decision-Software.pdf                                                                                                                                  | 2026-12-13 | CDS 医疗器械边界                                                                                                             | 2027-12-13         |
| B12  | Mordor Digital Front Door Market                              | T1  | 未标注             | 2026–2032 | 预测模型             | E2    | https://www.mordorintelligence.com/industry-reports/digital-front-door-market                                                                                                                                                                        | 2026-12-13 | 宽口径市场规模                                                                                                               | 2027-12-13         |
| B13  | Research and Markets / GlobeNewswire                          | T1  | 2026-11-11         | 2026–2036 | 预测模型             | E2    | https://www.globenewswire.com/de/news-release/2026/11/11/3400923/28124/en/global-healthcare-digital-front-door-market-size-share-and-forecast-2026-2036-ai-cloud-and-telehealth-adoption-to-drive-16-5-cagr-and-reach-usd-136-5-billion-by-2036.html | 2026-12-13 | 宽口径市场规模                                                                                                               | 2027-11-11         |
| B14  | Straits Patient Intake Software                               | T1  | 未标注             | 2025–2034 | 预测模型             | E2    | https://straitsresearch.com/report/patient-intake-software-market                                                                                                                                                                                    | 2026-12-13 | 窄口径市场规模                                                                                                               | 2027-12-13         |
| B15  | Verified Market Reports Patient Intake                        | T1  | 未标注             | 2026–2034 | 预测模型             | E2    | https://www.verifiedmarketreports.com/product/patient-intake-software-market/                                                                                                                                                                        | 2026-12-13 | 窄口径市场规模                                                                                                               | 2027-12-13         |
| B16  | Research Nester Patient Intake                                | T1  | 未标注             | 2025–2035 | 预测模型             | E2    | https://www.researchnester.jp/industry-reports/global-patient-intake-software-market/1298                                                                                                                                                            | 2026-12-13 | 窄口径市场规模                                                                                                               | 2027-12-13         |
| B17  | Bain/KLAS Healthcare IT Investment                            | T1  | 2026（未标注月日） | 2026      | 2026 调研            | E2    | https://www.bain.com/ru/about/media-center/press-releases/2026/healthcare-it-investment-stays-resilient-despite-saaspocalypse-fears-bain-company-and-klas-research/                                                                                  | 2026-12-13 | 采购优先级                                                                                                                   | 2027-12-13         |
| B18  | BDO State of Digital Transformation                           | T1  | 2026（未标注月日） | 2026      | 2026 调研            | E2    | https://insights.bdo.com/BDOs-State-of-Digital-Transformation-Healthcare-Survey.html                                                                                                                                                                 | 2026-12-13 | 数字转型预算                                                                                                                 | 2027-12-13         |
| B19  | MGMA Agentic Impact for Intake                                | T1  | 2026（未标注月日） | 2026      | 2026 调研            | E2    | https://www.mgma.com/getkaiasset/3d85ddee-e329-4280-b726-3a93d63c7771/InsightHealth-MGMA-Agentic-Impact-for-Intake-and-Beyond-Final.pdf                                                                                                              | 2026-12-13 | AI agent 采购标准                                                                                                            | 2027-12-13         |
| B20  | Phreesia FY2026 10-K                                          | T1  | 2026（SEC 文件）   | FY2026    | FY2026               | E1    | https://www.sec.gov/Archives/edgar/data/1412408/000141240826000158/phr-fy2610k.pdf                                                                                                                                                                   | 2026-12-13 | Phreesia 财务、客户与访问量                                                                                                  | 2027 10-K 发布后   |
| B21  | Phreesia IR Presentation                                      | T1  | 2026（未标注月日） | FY2026    | FY2026               | E3    | https://s24.q4cdn.com/837435241/files/doc_financials/2026/q4/Q4-FY26-IR-Presentation.pdf                                                                                                                                                             | 2026-12-13 | 厂商口径与 TAM（Total Addressable Market，总可服务市场）                                                                     | 2027-12-13         |
| B22  | Luma Health Platform                                          | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.lumahealth.io/platform?hsLang=en                                                                                                                                                                                                         | 2026-12-13 | Luma 能力                                                                                                                    | 2027-12-13         |
| B23  | Artera Intake                                                 | T1  | 2026（未标注月日） | 2026      | 2026 产品发布        | E3    | https://artera.io/news/agentic-intake-to-improve-patient-access-with-ai/                                                                                                                                                                             | 2026-12-13 | Artera Intake 能力                                                                                                           | 2027-12-13         |
| B24  | Clearwave Facts                                               | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.clearwaveinc.com/facts/                                                                                                                                                                                                                  | 2026-12-13 | Clearwave 厂商口径                                                                                                           | 2027-12-13         |
| B25  | Notable Health                                                | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.notablehealth.com/                                                                                                                                                                                                                       | 2026-12-13 | Notable 产品定位                                                                                                             | 2027-12-13         |
| B26  | Abridge                                                       | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.abridge.com/                                                                                                                                                                                                                             | 2026-12-13 | ambient documentation 对照                                                                                                   | 2027-12-13         |
| B27  | Epic MyChart / open.epic                                      | T1  | 未标注             | 2026      | 现行文档             | E1/E3 | https://open.epic.com/                                                                                                                                                                                                                               | 2026-12-13 | EHR 原生能力与 API                                                                                                           | 2027-12-13         |
| B28  | Talkdesk Healthcare Experience Cloud                          | T1  | 2026-06-17         | 2026      | 现行产品页           | E3    | https://www.talkdesk.com/call-center-solutions/healthcare/                                                                                                                                                                                           | 2026-12-13 | Talkdesk 医疗能力                                                                                                            | 2027-06-17         |
| B29  | Talkdesk AI Agents for Healthcare                             | T1  | 2025-03-03         | 2025      | 2025 发布            | E3    | https://www.talkdesk.com/news-and-press/press-releases/ai-agents-for-healthcare/                                                                                                                                                                     | 2026-12-13 | 医疗 AI agent 产品方向                                                                                                       | 2027-03-03         |
| B30  | Talkdesk 2026 CX Awards                                       | T1  | 2026-10-26         | 2026      | 2026 奖项            | E3    | https://www.talkdesk.com/news-and-press/press-releases/2026-cx-innovators-awards-winners/                                                                                                                                                            | 2026-12-13 | Memorial 等客户结果                                                                                                          | 2027-10-26         |
| B31  | Evara Health Customer Story                                   | T1  | 未标注             | 2026      | 现行客户案例         | E3    | https://www.talkdesk.com/de-de/customers/evara-health/                                                                                                                                                                                               | 2026-12-13 | FQHC 客户案例                                                                                                                | 2027-12-13         |
| B32  | Memorial Customer Story                                       | T1  | 未标注             | 2026      | 现行客户案例         | E3    | https://talkdesk.com/it-it/customers/memorial-healthcare-system/                                                                                                                                                                                     | 2026-12-13 | IDN 客户案例                                                                                                                 | 2027-12-13         |
| B33  | MedPAC ASC Status Report                                      | T1  | 2026-03            | 2024      | 2026 报告            | E1    | https://www.medpac.gov/wp-content/uploads/2026/03/Mar26_Ch11_MedPAC_Report_To_Congress_SEC.pdf                                                                                                                                                       | 2026-12-13 | ASC 数量与服务量                                                                                                             | 2027-03            |
| B34  | CMS CY2026 OPPS/ASC Fact Sheet                                | T1  | 2025-11-21         | 2026      | CY2026               | E1    | http://www.shturl.cc/c306bb51a329b26b02804583047f642f                                                                                                                                                                                                | 2026-12-13 | ASC 支付与数量                                                                                                               | 2027 规则发布后    |
| B35  | KFF ACA Marketplace Insurers 2026                             | T1  | 2026-06-11         | 2026      | 2026                 | E2    | https://www.kff.org/affordable-care-act/how-has-insurer-participation-in-the-aca-marketplaces-changed-in-2026/                                                                                                                                       | 2026-12-13 | payer 市场结构                                                                                                               | 2027-06-11         |
| B36  | AMA Physician Practice Characteristics                        | T1  | 2025-06-24         | 2024      | 2024 调研            | E2    | https://www.ama-assn.org/practice-management/private-practices/smaller-share-doctors-private-practice-ever                                                                                                                                           | 2026-12-13 | 诊所规模与 private practice                                                                                                  | 2027-06-24         |
| B37  | PMC MyChart Patient Experiences                               | T1  | 2025（未标注月日） | 2025      | 2025                 | E1    | https://pmc.ncbi.nlm.nih.gov/articles/PMC11803326/                                                                                                                                                                                                   | 2026-12-13 | portal 注册与认证障碍                                                                                                        | 2027-12-13         |
| B38  | AAP Low Health Literacy and LEP                               | T1  | 2026-08-17         | 2026      | 现行指导             | E2    | https://www.aap.org/en/practice-management/providing-patient--and-family-centered-care/addressing-low-health-literacy-and-limited-english-proficiency                                                                                                | 2026-12-13 | 健康素养和 LEP 摩擦                                                                                                          | 2027-08-17         |
| B39  | Frontiers No-show and OAS Study                               | T1  | 2025-05-02         | 2020–2024 | 2025                 | E1    | https://www.frontiersin.org/journals/digital-health/articles/10.3389/fdgth.2025.1567397/pdf                                                                                                                                                          | 2026-12-13 | no-show 与提醒效果                                                                                                           | 2027-05-02         |
| B40  | AMA Baptist Specialty Ordering                                | T1  | 2026-03-09         | 2025–2026 | 2026                 | E2    | https://www.ama-assn.org/practice-management/digital-health/streamlining-specialty-ordering-saves-care-teams-over-600-hours                                                                                                                          | 2026-12-13 | 系统集成与工时节省                                                                                                           | 2027-03-09         |
| B41  | VaxCare/Office Practicum Integration                          | T1  | 2026-04-21         | 2026      | 2026                 | E3    | https://www.prnewswire.com/news-releases/vaxcare-and-office-practicum-announce-enhanced-integration-to-streamline-vaccinations-for-pediatric-practices-302748694.html                                                                                | 2026-12-13 | 疫苗工作流竞品证据                                                                                                           | 2027-04-21         |
| B42  | Availity Multi-Payer Provider Portal                          | T2  | 未标注发布日期     | 现行网页  | 2026访问             | E3    | https://www.availity.com/multi-payer-portal/                                                                                                                                                                                                         | 2026-12-13 | 多 payer eligibility、claims、PA 与 provider portal                                                                          | 2027-12-13         |
| B43  | Waystar Prior Authorization Platform                          | T2  | 未标注发布日期     | 现行网页  | 2026访问             | E3    | https://www.waystar.com/our-platform/financial-clearance/authorizations-suite/                                                                                                                                                                       | 2026-12-13 | RCM、eligibility、PA、denial 自动化                                                                                          | 2027-12-13         |
| B44  | Phreesia Launches VoiceAI                                     | T1  | 2025-09-02         | 新闻稿    | 2025                 | E3    | https://www.phreesia.com/news/phreesia-launches-voiceai-a-conversational-ai-solution-to-transform-call-management-in-healthcare/                                                                                                                     | 2026-12-13 | VoiceAI 自然语言来电、意图识别、路由和文档                                                                                   | 2027-12-13         |
| B45  | Phreesia VoiceAI Product Page                                 | T2  | 未标注日期         | 现行网页  | 2026访问             | E3    | https://www.phreesia.com/voiceai/                                                                                                                                                                                                                    | 2026-12-13 | VoiceAI 任务处理、审计、chart write-back 与厂商效果口径                                                                      | 2027-12-13         |
| B46  | Artera Agentic Intake                                         | T1  | 2026-11-19         | 新闻稿    | 2026                 | E3    | https://artera.io/news/agentic-intake-to-improve-patient-access-with-ai/                                                                                                                                                                             | 2026-12-13 | Intake Hub、voice/text/web、EHR 写入和异常可见性                                                                             | 2027-12-13         |
| B47  | Clearwave AI Patient Engagement Platform                      | T2  | 未标注日期         | 现行网页  | 2026访问             | E3    | https://www.clearwaveinc.com/patient-engagement-platform/                                                                                                                                                                                            | 2026-12-13 | Voice AI、预约、eligibility、PM/EHR 回写                                                                                     | 2027-12-13         |
| B48  | Experian Health State of Patient Access 2025                  | T2  | 2025-04-28         | 2025-02   | 不适用               | E3    | https://www.experian.com/blogs/healthcare/the-state-of-patient-access-2025/                                                                                                                                                                          | 2026-12-14 | 登记数据准确率、拒付主因与核验紧迫性                                                                                         | 2028-04-28         |
| B49  | Five9 Healthcare Contact Center                               | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.five9.com/solutions/healthcare                                                                                                                                                                                                           | 2026-12-15 | Five9 身份核验、AI agent、Epic Fusion 集成与 AdventHealth 案例                                                               | 2027-12-15         |
| B50  | NICE Healthcare CXone                                         | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.nice.com/industries/healthcare                                                                                                                                                                                                           | 2026-12-15 | NICE CXone 患者接入、EHR 集成与 200+ 集成                                                                                    | 2027-12-15         |
| B51  | Perspective AI 患者 intake 用例页                             | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://getperspective.ai/use-cases/patient-intake                                                                                                                                                                                                   | 2026-12-15 | AI 对话式患者 intake：症状/病史/用药/紧急度、结构化字段进 EHR、分诊标记；约 90% 完成率为厂商口径                             | 2027-12-15         |
| B52  | Yosi Health 与 Elation Health 合作报道                        | T1  | 2025-04-22         | 2025      | 2025 发布            | E3    | https://www.vbdata.cn/intelDetail/709336                                                                                                                                                                                                             | 2026-12-15 | Yosi 数字 intake、自预约、pre-visit check-in、实时保险核验                                                                   | 2027-04-22         |
| B53  | NICE CXone 与 Epic 集成新闻稿                                 | T1  | 2026-04-13         | 2026      | 2026 发布            | E3    | https://www.nice.com/press-releases/nice-cxone-integration-with-epic-brings-patient-engagement-and-context-into-one-workspace                                                                                                                        | 2026-12-15 | CXone 与 Epic 的集成关系                                                                                                     | 2027-05-01         |
| B54  | Klara / ModMed Patient Engagement 官网                        | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.klara.com/                                                                                                                                                                                                                               | 2026-12-15 | Klara 患者消息、intake 表单、在线预约、check-in、文本支付与 ModMed EHR/PM 集成                                               | 2027-12-15         |
| B55  | Suki 官网                                                     | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.suki.ai/                                                                                                                                                                                                                                 | 2026-12-15 | ambient 记录、EHR 同步与四家 EHR 深度集成；400+ health systems                                                               | 2027-12-15         |
| B56  | pVerify 官网                                                  | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.pverify.com/                                                                                                                                                                                                                             | 2026-12-15 | 实时 eligibility 核验 API 与 RCM/EHR/PM 集成                                                                                 | 2027-12-15         |
| B57  | Eligible 官网                                                 | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://eligible.com/                                                                                                                                                                                                                                | 2026-12-15 | API-first 保险计费：eligibility、估价、claims、remits；311,000+ providers                                                    | 2027-12-15         |
| B58  | Stedi Healthcare                                              | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.stedi.com/healthcare                                                                                                                                                                                                                     | 2026-12-15 | headless clearinghouse：实时 270/271、claims、3,500+ payer                                                                   | 2027-12-15         |
| B59  | Genesys Healthcare Solutions                                  | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.genesys.com/solutions/healthcare                                                                                                                                                                                                         | 2026-12-15 | Genesys Health CX 与 Epic 原生集成、700+ 医疗客户、AI 预约/随访/保险核验                                                     | 2027-12-15         |
| B60  | Oracle Health Consumer Experience                             | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.oracle.com/health/consumer-experience/                                                                                                                                                                                                   | 2026-12-15 | Oracle Health Patient Portal 的 check-in、registration、预就诊文书、账单支付与消费者沟通                                     | 2027-12-15         |
| B61  | Oracle Health Patient Portal Cloud Service Release Notes      | T1  | 未标注             | 2026      | 现行文档             | E1/E3 | https://docs.oracle.com/en/industries/health/health-patient-portal/pp-release-notes/patient-portal-site.html                                                                                                                                         | 2026-12-15 | Patient Portal 的患者问卷、预约、注册与账单功能（官方文档）                                                                  | 2027-12-15         |
| B62  | Optum Patient Access（Pre-Care RCM）                          | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://business.optum.com/en/operations-technology/revenue-cycle-management/patient-access.html                                                                                                                                                     | 2026-12-15 | Patient Financial Clearance：digital intake、eligibility checks、coverage discovery、cost estimates、prior authorization     | 2027-12-15         |
| B63  | Microsoft for Healthcare（Dragon Copilot，Nuance DAX 现归属） | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://www.microsoft.com/en-us/health-solutions                                                                                                                                                                                                     | 2026-12-15 | Dragon Copilot 的临床文档自动化；nuance.com 已跳转至此                                                                       | 2027-12-15         |
| B64  | Yosi Health 官网                                              | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://yosi.health/                                                                                                                                                                                                                                 | 2026-12-15 | Yosi 的 pre-arrival intake/check-in、自预约、双向短信、on-demand 同意书与筛查问卷、诊前诊后收款、实时双向 EMR 集成与客户案例 | 2027-12-15         |
| B65  | Nuance Dragon 官网（Nuance is now Microsoft）                 | T1  | 未标注             | 2026      | 现行产品页           | E3    | https://dragon.nuance.com/en-us/home                                                                                                                                                                                                                 | 2026-12-15 | Nuance 已并入 Microsoft，医疗解决方案指向 Microsoft for Healthcare                                                           | 2027-12-15         |
| B66  | Microsoft + Nuance 新闻专题页                                 | T1  | 2022-03            | 2022      | 2022-03 完成收购     | E3    | https://news.microsoft.com/nuance/                                                                                                                                                                                                                   | 2026-12-15 | Microsoft 完成对 Nuance 的收购；Nuance DAX 归入 Microsoft 医疗产品线                                                         | 2027-12-15         |

所以：引用证据时必须同时给 T 与 E，缺一项就无法判断可用性。

## B.2 已过时或未采用引用

表 B-2 回答：哪些材料未采用、为什么、用什么替代。

|                                                   |                                                                  |                                                  |
|---------------------------------------------------|------------------------------------------------------------------|--------------------------------------------------|
| 未采用材料类型                                    | 未采用原因                                                       | 当前替代来源                                     |
| 2026 年 Federal Register 之前的 ONC 认证规则分析  | 部分认证项目和标准已在 2026 规则中调整，二手分析可能保留旧口径。 | Federal Register 2026 ONC Rule；ONC Playbook     |
| FDA CDS 旧 draft guidance 与基于 draft 的法律解读 | final guidance 已更新非器械 CDS 条件和 HCP 独立审查要求。        | HHS/FDA 2025 CDS Final Guidance                  |
| 未给出方法、样本或数据年份的媒体市场规模转述      | 无法核对纳入模块，容易把宽口径 DFD 与窄口径 intake 混用。        | Mordor、Straits、VMR、Research Nester 原始报告页 |

# 附录 C 术语表

说明：专业名词、技术术语与缩写保留英文；中文解释仅说明本报告采用的含义和边界。

## C.1 专业术语

表 C-1 回答：专业术语的英文、中文译名、白话解释与出现章节。

|                                                                  |                        |                                                                                               |                    |
|------------------------------------------------------------------|------------------------|-----------------------------------------------------------------------------------------------|--------------------|
| **英文全称**                                                     | **中文译名**           | **白话解释**                                                                                  | **出现在哪些章节** |
| 270/271                                                          | 270/271 交易           | ASC X12N eligibility inquiry 与 response 交易。                                               | 2/3                |
| allergies                                                        | 过敏信息               | 过敏信息；通常还需记录反应类型，而不只是药物名称。                                            | 3/4                |
| Allowed Amount                                                   | 核准金额               | payer 合同下认可的服务金额，可能不同于机构收费。                                              | 12/13              |
| Annual Contract Value (ACV)                                      | 年度合同价值           | 客户合同在一年内的价值，可能包含订阅和使用量。                                                | 8                  |
| Annual Recurring Revenue (ARR)                                   | 年度经常性收入         | 每年重复发生的订阅收入，不含一次性实施费。                                                    | 8                  |
| Application Programming Interface (API)                          | 应用程序编程接口       | 系统之间按约定调用数据或能力的标准方式。                                                      | 6/11               |
| Artificial Intelligence Agent (AI Agent)                         | AI 智能体              | 可理解目标、调用系统、执行多步任务并在失败时升级的软件。                                      | 5/9/11             |
| ASC X12N 278 Health Care Services Review                         | 278 交易               | 用于 prior authorization、服务审查或 referral 相关电子交易。                                  | 11                 |
| assignment of benefits                                           | 保险金支付授权         | 授权保险将 benefits 支付给提供服务的机构。                                                    | 3                  |
| Average Handling Time (AHT)                                      | 平均处理时长           | 一次通话或任务从开始到完成的平均处理时间。                                                    | 8                  |
| Beachhead                                                        | 滩头                   | 首先占领并作为后续扩张基础的细分市场。                                                        | 7                  |
| benefits                                                         | 保险福利               | 保险福利信息，如 copay、deductible、coinsurance、服务限制。                                   | 2/3                |
| Business Associate Agreement (BAA)                               | 业务伙伴协议           | 覆盖 PHI 处理责任和安全义务的合同安排。                                                       | 8/9                |
| Business Process Outsourcing (BPO)                               | 业务流程外包           | 把部分运营流程交给外部服务商执行。                                                            | 10                 |
| Carte Vitale                                                     | 法国健康保险卡         | 法国健康保险卡，含报销所需行政信息，不是支付卡。                                              | 2                  |
| check-in                                                         | 到院确认/签到          | 患者到达后确认到场并进入就诊流程；也可能包含表单、copay、consent。                            | 2/4                |
| Claim                                                            | 理赔申报单             | 服务后向 payer 提交患者、诊断、服务代码和金额以请求付款。                                     | 11                 |
| Clean Claim                                                      | 无错误理赔单           | 字段完整、格式正确、可进入处理流程的 claim。                                                  | 13                 |
| clearinghouse                                                    | 清算中心               | 处理或转换医疗电子交易的机构。                                                                | 2/4                |
| Clinical Decision Support (CDS)                                  | 临床决策支持           | 向 HCP 或患者提供信息、建议或风险提示；是否属于医疗器械取决于透明度和使用场景。               | 5/9                |
| clinical intake                                                  | 临床信息采集           | 围绕病史、症状、用药、过敏、screeners、PRO 等临床信息的采集。                                 | 2/3                |
| COB                                                              | 福利协调               | Coordination of Benefits，多份保险之间确定主付/次付顺序。                                     | 3/4                |
| Compound Annual Growth Rate (CAGR)                               | 复合年增长率           | 按多年期间折算的年化增长率。                                                                  | 5/8                |
| consent to treat                                                 | 治疗同意               | 同意接受评估和治疗的一般文件。                                                                | 3                  |
| Contact Center as a Service (CCaaS)                              | 呼叫中心即服务         | 云上交付的 contact center 订阅能力，包含语音、路由、坐席、报表和管理。                        | 5/9                |
| Contribution Margin                                              | 贡献毛利               | 收入扣除变动成本后用于覆盖固定成本和利润的部分。                                              | 8                  |
| copay / coinsurance / deductible                                 | copay/共同保险/起付额  | 患者成本分担类型；具体金额依计划和服务变化。                                                  | 2/3                |
| Current Procedural Terminology (CPT)                             | 当前操作术语编码       | 描述医疗服务和程序的编码体系。                                                                | 10                 |
| Customer Acquisition Cost (CAC)                                  | 客户获取成本           | 获取一个客户所需销售、市场和售前等成本。                                                      | 8                  |
| Customer Experience Automation (CXA)                             | 客户体验自动化         | 用 AI agent 编排并执行客户服务任务，而不只是提供固定问答。                                    | 5/9                |
| Customer Relationship Management (CRM)                           | 客户关系管理           | 管理客户信息、互动和服务流程的系统。                                                          | 8/9                |
| Date of Birth (DOB)                                              | 出生日期               | 患者身份匹配常用字段。                                                                        | 8/11               |
| Denial                                                           | 拒付                   | payer 不支付或拒绝某项 claim，需要解释、补材料或返工。                                        | 11                 |
| Digital Front Door (DFD)                                         | 数字门户               | 患者接触医疗系统的数字入口集合，可能包含预约、消息、门户、telehealth、check-in 和 analytics。 | 5/6                |
| EDI                                                              | 电子数据交换           | Electronic Data Interchange，电子数据交换。                                                   | 3                  |
| eGK                                                              | 德国电子医疗数据卡     | 德国 electronic medical data card，用于证明 GKV 保险身份。                                    | 2                  |
| EHR                                                              | 电子健康记录           | Electronic Health Record，电子健康记录。                                                      | 2/4                |
| Electronic Health Information (EHI)                              | 电子健康信息           | 以电子形式记录、可识别个人的健康信息。                                                        | 5/8                |
| Electronic Prior Authorization (ePA)                             | 电子事先授权           | 以电子方式提交和跟踪 prior authorization。                                                    | 10/12              |
| eligibility                                                      | 保险资格               | 核验患者在特定日期是否具备保险覆盖。                                                          | 2/3                |
| Evidence Level E1/E2/E3                                          | 证据等级               | 本报告对证据可靠性的分级，独立于 T1/T2/T3 时效档位。                                          | 附录B              |
| Fast Healthcare Interoperability Resources (FHIR)                | 快速医疗互操作资源     | 基于 API 的现代医疗数据交换标准，使用资源模型表达患者、保险和临床数据。                       | 9/11               |
| Fax                                                              | 传真                   | 仍常用于医疗文档、转诊和记录交换的渠道。                                                      | 3.6/10             |
| Federally Qualified Health Center (FQHC)                         | 联邦合格健康中心       | 接受联邦资助、服务 underserved community 的社区医疗组织，常按滑动收费。                       | 7                  |
| FHIR CoverageEligibilityRequest                                  | FHIR 资格核验请求      | FHIR 中用于发起保险资格/福利核验的资源。                                                      | 11                 |
| Fully Loaded Cost                                                | 全负担成本             | 包含工资、福利、税费和管理摊销的完整人力成本。                                                | 8                  |
| GDPR                                                             | 通用数据保护条例       | 欧盟个人数据保护规则；仅作为欧洲制度背景，不做合规展开。                                      | 2                  |
| Gross Margin                                                     | 毛利率                 | 收入扣除直接成本后占收入的比例。                                                              | 8                  |
| guarantor                                                        | 付款责任人             | 对账户或付款承担责任的个人或主体，可能不是患者本人。                                          | 3/4                |
| Healthcare Professional (HCP)                                    | 医疗专业人员           | 提供医疗服务或参与临床决策的专业人员。                                                        | 5/8                |
| HIPAA                                                            | 健康保险流通与责任法案 | 美国健康信息隐私、安全和交易相关法律框架。                                                    | 2/3                |
| HPI                                                              | 现病史                 | History of Present Illness，现病史；描述本次问题的发生、持续时间、特征和相关因素。            | 3/4                |
| Ideal Customer Profile (ICP)                                     | 理想客户画像           | 最适合产品切入和销售资源投入的客户类型。                                                      | 7                  |
| Information Blocking                                             | 信息阻断               | 厂商或机构不合理地阻碍 EHI 访问、交换或使用的行为。                                           | 5                  |
| informed consent                                                 | 知情同意               | 知情同意；在理解风险、收益、替代方案等后同意特定治疗或操作。                                  | 3                  |
| intake                                                           | 信息采集               | 行政 registration 与临床 intake 的上位词。                                                    | 2/3                |
| Integrated Delivery Network (IDN)                                | 整合医疗网络           | 拥有医院、门诊、专科和相关服务的大型医疗组织。                                                | 7                  |
| Interactive Voice Response (IVR)                                 | 交互式语音应答         | 电话中的语音/按键菜单和路由系统，可用于身份识别、预约和自助服务。                             | 9/11               |
| International Classification of Diseases, 10th Revision (ICD-10) | 国际疾病分类第十版     | 用于诊断编码和 billing 的标准分类。                                                           | 10                 |
| Key Performance Indicator (KPI)                                  | 关键绩效指标           | 衡量流程或业务结果的核心指标。                                                                | 7/8                |
| LEP                                                              | 英语能力有限           | Limited English Proficiency，英语能力有限。                                                   | 2/4                |
| Management Services Organization (MSO)                           | 管理服务组织           | 为多家诊所提供管理、IT、账单、排班或运营服务的组织。                                          | 7                  |
| medication reconciliation                                        | 用药核对               | 用药核对；比较当前用药与记录、医嘱，识别差异。                                                | 3/4                |
| member ID / group number                                         | 会员 ID/组号           | 保险身份与雇主/计划组标识；用于 payer 系统匹配。                                              | 3                  |
| Member Service                                                   | 会员服务               | payer 面向 member 的咨询和问题处理服务。                                                      | 10/12              |
| Multi-Factor Authentication (MFA)                                | 多因素认证             | 通过两种或以上验证因素确认身份。                                                              | 3.6/10             |
| NHS number / GMS1                                                | NHS 编号/GMS1 表单     | NHS 患者识别号及 GP 注册相关表单；仅作对照。                                                  | 2                  |
| NPP                                                              | 隐私实践通知           | Notice of Privacy Practices，隐私实践通知；acknowledgment 不等于治疗同意。                    | 3                  |
| Optical Character Recognition (OCR)                              | 光学字符识别           | 把图片、扫描件或 fax 中的文字转成可处理文本。                                                 | 10/14              |
| packet                                                           | 资料包                 | 机构打包给患者填写或审阅的一组表单/材料，也可能包含内部流程材料。                             | 2/3/4/10           |
| Patient Access                                                   | 患者接入               | 患者获得预约、信息、沟通和进入服务的能力与流程，常由集中 access center 承担。                 | 5/7                |
| Payback Period                                                   | 回收期                 | 赚回初始投入所需时间。                                                                        | 8                  |
| Payer Notification                                               | 保险预通知             | 特定大额、住院或手术服务前向 payer 告知，具体规则依计划变化。                                 | 11                 |
| PM                                                               | 诊所管理系统           | Practice Management system，管理预约、账户、billing 等行政流程。                              | 2/4                |
| PMH                                                              | 既往病史               | Past Medical History，既往病史。                                                              | 3                  |
| preregistration                                                  | 预登记                 | 就诊前提前收集和核验行政、保险或联系方式，减少到院处理。                                      | 2/4                |
| Prior Authorization                                              | 事先授权               | 特定服务、药物或手术需要 payer 先审核并同意支付。                                             | 7/11               |
| PRO                                                              | 患者报告结局           | Patient-Reported Outcome，患者直接报告的健康或症状结果。                                      | 3/4                |
| Proof of Concept (POC)                                           | 概念验证               | 用小范围实验验证关键假设是否成立。                                                            | 0/1/12/14          |
| Protected Health Information (PHI)                               | 受保护健康信息         | HIPAA 下可识别个人身份的健康相关信息。                                                        | 5/8                |
| Quality Assurance (QA)                                           | 质量保证               | 对服务质量、流程合规和结果进行检查与改进。                                                    | 8/9                |
| Quality Improvement (QI)                                         | 质量改进               | 用数据和流程方法持续改进质量。                                                                | 14                 |
| Referral                                                         | 转诊                   | 把患者转介给其他医生或机构评估/治疗。                                                         | 10/14              |
| registration                                                     | 登记                   | 建立或更新患者行政记录的过程，重点是身份、联系方式、地址、guarantor 和保险。                  | 2/3                |
| Return on Investment (ROI)                                       | 投资回报率             | 投入与回报之间的比例，用于判断客户财务收益。                                                  | 5/8                |
| Revenue Cycle Management (RCM)                                   | 收入周期管理           | 从资格、授权、编码、claim 到回款和拒付管理的财务流程。                                        | 5/7/11             |
| rooming                                                          | 带诊/入诊室流程        | 患者进入检查室后，MA/nurse 完成 vitals、用药、过敏、HPI 等流程。                              | 2/4                |
| ROS                                                              | 系统回顾               | Review of Systems，系统回顾；按身体系统询问症状。                                             | 3/附录C            |
| Run-rate                                                         | 运行率/年化推算        | 把当前周期结果按时间比例推算成年化值。                                                        | 8                  |
| screening / screener                                             | 筛查                   | 按规则或问卷识别风险、症状或 care gap；不等于最终诊断。                                       | 3/4                |
| Section 1557                                                     | ACA 第 1557 条         | ACA 反歧视条款，覆盖接受联邦财政资助的健康项目或活动。                                        | 3/4                |
| Service Level Agreement (SLA)                                    | 服务水平协议           | 约定可用性、响应时间和服务责任的合同。                                                        | 12                 |
| Serviceable Addressable Market (SAM)                             | 可服务市场             | 考虑地区、客户类型和产品能力后实际可服务的市场。                                              | 8                  |
| Serviceable Obtainable Market (SOM)                              | 可获得市场             | 在特定时间、销售能力和竞争条件下预计能拿到的市场。                                            | 8                  |
| Short Message Service (SMS)                                      | 短消息服务             | 手机短信渠道，常用于提醒、链接和患者沟通。                                                    | 6/8                |
| Software as a Service (SaaS)                                     | 软件即服务             | 通过订阅方式交付和使用的云软件。                                                              | 8                  |
| Subject Matter Expert (SME)                                      | 领域专家               | 提供特定行业、流程或专业知识的人。                                                            | 12/14              |
| subscriber                                                       | 参保人                 | 保险计划的参保人；患者可能是其 dependent。                                                    | 3                  |
| Talkdesk Agent Workspace                                         | 坐席工作台             | 真人坐席统一查看客户、系统、知识和下一步动作的桌面。                                          | 9                  |
| Talkdesk Navigator                                               | Talkdesk 智能路由      | 根据 intent、客户数据和队列决定来电如何分配或自助处理。                                       | 9                  |
| telehealth consent                                               | 远程医疗同意           | 远程医疗场景下对沟通方式、隐私、技术限制和应急安排的同意。                                    | 3/4                |
| Time Tier T1/T2/T3                                               | 时效档位               | 本报告对资料有效期的分级，独立于 E1/E2/E3 证据等级。                                          | 附录B              |
| Title VI                                                         | 民权法案第六章         | 美国 Civil Rights Act 中基于原国籍等的反歧视要求，与语言服务相关。                            | 3/4                |
| Total Addressable Market (TAM)                                   | 总可服务市场           | 在给定口径下理论上可覆盖的总体市场规模。                                                      | 5/8                |
| vitals                                                           | 生命体征               | 生命体征，如血压、心率、体温、呼吸、身高体重等。                                              | 4                  |
| VOB                                                              | 福利核验               | Verification of Benefits，福利核验；是服务前估计，不保证 claim 支付。                         | 3/4                |
| Write-back                                                       | 回写                   | 把自动化流程结果写回 EHR/PM 等业务系统。                                                      | 12/14              |

## C.2 机构与来源简称

表 C-2 回答：机构与来源简称的全称、译名与出现章节。

|                                                         |                                |                                                                             |                    |
|---------------------------------------------------------|--------------------------------|-----------------------------------------------------------------------------|--------------------|
| **英文全称**                                            | **中文译名**                   | **白话解释**                                                                | **出现在哪些章节** |
| Agency for Healthcare Research and Quality (AHRQ)       | 美国医疗保健研究与质量局       | 支持医疗质量、安全和循证研究的联邦机构。                                    | 2/4                |
| American Academy of Family Physicians (AAFP)            | 美国家庭医师学会               | 家庭医学和 primary care 专业协会。                                          | 2/3/4              |
| Availity                                                | Availity                       | 多 payer 交易网络与 provider portal 厂商，覆盖 eligibility、claims、PA 等。 | 6.2/6.4            |
| Bain & Company                                          | 贝恩公司                       | 全球战略咨询机构，本报告使用其与 KLAS 的医疗 IT 投资调研。                  | 5/7/10             |
| Centers for Medicare & Medicaid Services (CMS)          | 美国医疗保险和医疗补助服务中心 | 负责 Medicare、Medicaid 与交易规则的联邦机构。                              | 2/3/5/8/11         |
| KLAS Research                                           | KLAS                           | 医疗 IT 行业研究与评级机构。                                                | 5/7/10             |
| Medical Group Management Association (MGMA)             | 美国医疗集团管理协会           | 提供医疗集团运营、薪酬和实践管理数据的行业协会。                            | 3/4/5/7/10         |
| Medicare Payment Advisory Commission (MedPAC)           | Medicare 支付政策咨询委员会    | 向美国国会提供 Medicare 支付政策建议的独立机构。                            | 7                  |
| National Council for Prescription Drug Programs (NCPDP) | 美国处方药物项目委员会         | 制定药房相关交易和通信标准的组织。                                          | 10                 |
| U.S. Department of Health and Human Services (HHS)      | 美国卫生与公众服务部           | 联邦医疗与公共卫生监管机构，负责 HIPAA 等规则。                             | 2/3/4/5            |
| Waystar                                                 | Waystar                        | RCM 软件厂商，覆盖 eligibility、PA、claims、denial 等。                     | 6.2/6.4            |

# 附录 D 商业价值模型参数与 POC 测量字典

## D.1 公式、参数取值、来源与敏感性区间

表 D-1 回答：每个模型公式的参数取值、来源与敏感性区间。

|      |                                                            |                                     |                |             |
|------|------------------------------------------------------------|-------------------------------------|----------------|-------------|
| 编号 | 公式                                                       | 参数取值                            | 来源           | 敏感性区间  |
| D01  | 自动化完成量 × 节省分钟 ÷ 60 × fully loaded cost           | 60,000；3 分钟；32 美元/小时        | 7.3；模型假设  | 各参数 ±30% |
| D02  | 异常 visits × 基线分钟 × 改进比例 ÷ 60 × fully loaded cost | 14,400；12 分钟；40%；32 美元/小时  | 11.4；模型假设 | 各参数 ±30% |
| D03  | claims × denial 率 × 可避免比例 × 平均 claim 金额          | 126,000；2.5%；30%；160 美元        | 11.6；模型假设 | 各参数 ±30% |
| D04  | visits × no-show 率 × 恢复比例 × contribution margin       | 120,000；8%；10%；45 美元           | 7.1；模型假设  | 各参数 ±30% |
| D05  | LEP visits × 平均分钟 × 替代比例 × 单价                    | 14,400；6 分钟；30%；1.25 美元/分钟 | 4.4；模型假设  | 各参数 ±30% |
| D06  | 重复事件 × 分钟 × 减少比例 ÷ 60 × fully loaded cost        | 18,000；4 分钟；25%；32 美元/小时   | 3.6；模型假设  | 各参数 ±30% |

## D.2 POC 测量字典

表 D-2 回答：POC 每个指标如何定义、从哪取数、如何计入或排除。

|                        |                                                          |                          |                                          |
|------------------------|----------------------------------------------------------|--------------------------|------------------------------------------|
| 指标                   | 事件定义                                                 | 数据源                   | 计入/排除规则                            |
| successful completion  | 患者通过自动化流程完成指定任务且无需人工补录。           | 对话日志、PM/EHR、审计表 | 中途退出、系统失败、人工补关键字段不计入 |
| AHT                    | 从任务开始到完成或转人工的总时长。                       | telephony/事件日志       | 排队等待是否计入需在基线前固定口径       |
| eligibility response   | payer 或 clearinghouse 返回可解析响应。                  | 271/FHIR response        | AAA、超时、认证错误不计成功              |
| preventable denial     | 原因码属于身份、资格、COB、授权或信息缺失。              | denial reason code       | 医疗必要性、编码争议等不归入本项         |
| recovered no-show slot | 原 no-show 风险空位被重新预约并实际完成。                | EHR appointment          | 自然预约需通过对照组剔除                 |
| interpreter avoidance  | 例行信息采集由多语言自动化完成且未购买人工 interpreter。 | interpreter 发票/日志    | 临床沟通和复杂同意不纳入替代             |

## D.3 财务确认规则

硬节省：客户实际减少的加班、外包、语言服务或可验证人力支出，可按现金口径确认。

软节省：员工工时被重新分配但未减少现金支出，只能单独列示，不能等同于现金节省。

避免 denial：以实际 claim 状态、原因码和回款结果确认；服务前模型值只能作为 run-rate。

POC 年度化：必须说明样本量、周期、对照组和置信边界；不得把 8 周结果直接等同于全年合同收益。

# 附录 F 结论—证据—参数追溯矩阵

本附录把正文的关键结论、分析判断与模型参数逐条映射到证据或取值理由，使读者能判断每条主张属于可核查事实（给出 B 编号或新增来源）、分析判断（给出依据与推理）还是模型假设（给出取值理由与替换路径）。B 编号的来源、链接与访问日见附录 B；本附录新增来源见 F.3，访问日为 2026-12-15。附录 F 为本次新增的可审计性补强，不改动正文任何数字、打分与结论。

## F.1 关键结论与判断的证据映射

表 F-1 回答：正文每条关键结论、推断或判断属于哪一类、依据是什么、边界在哪里。

| **正文位置**    | **主张**                                                          | **类型**         | **依据**                                                                                    | **边界**                                                       |
|-----------------|-------------------------------------------------------------------|------------------|---------------------------------------------------------------------------------------------|----------------------------------------------------------------|
| 1 执行摘要      | patient access、RCM、电话异常是中型集团真实预算议题               | 可核查事实       | B17（Bain/KLAS，95% top-five、RCM 64%）、B19（MGMA，301+ calls、46% eligibility/PA 最耗时） | 仅采用新闻稿明确披露的比例，未披露具体数值的条目标注为定性判断 |
| 1 执行摘要      | 单点 chatbot 不足以形成产品，闭环须含对话、查询、异常、审计、回写 | 分析判断         | 由 2.3 节点交错、3.6 九种摩擦、6.4 拼装检验推出                                             | 判断，非公开事实；边界见 6.4.3「部分满足，非无人市场」         |
| 5.1 市场规模    | 窄口径 intake 2026 约 21–26 亿美元，非宽口径 258–347 亿           | 可核查事实+判断  | B14/B15/B16（窄口径）、B12/B13（宽口径）；表 5-1                                            | 第三方预测，E2，定义差异见 5.1                                 |
| 5.3 采购优先级  | 无统一「intake 软件预算」，须按客户科目核算                       | 可核查事实+推断  | B17、B18（BDO）、B19；5.2 四预算池                                                          | 公开资料确无统一占比，不得用 TAM 替代客户 ROI                  |
| 6.2 定位矩阵    | Talkdesk 语音靠前、结构化回写未证明                               | 分析判断         | B28/B29/B31/B32 + 表 6-4 X/Y 锚点                                                           | 回写能力仅作 POC 假设，不写成既有优势                          |
| 7.1 客户分层    | 中型集团/MSO/FQHC 痛点与预算最集中                                | 分析判断         | B36/B33/B35（规模）、B31/B32（样例）、B17/B19/B48（优先级）                                 | 痛感/付费/决策链为分级判断，非公开统计                         |
| 7.2 ICP 打分    | 中型集团/MSO/FQHC 加权 4.15 最高                                  | 分析模型输出     | 表 7-1 来源按五维换算；权重为本报告设定                                                     | 仅排序客户优先级，不参与第 10 章方向打分                       |
| 7.3 买家结构    | 使用者、经济买家、预算承担者是三个不同的人                        | 分析框架         | 5.2 四预算池 + B17/B19 采购标准 + B31/B32 案例                                              | 实际决策链待客户访谈验证                                       |
| 7.4 现有客户    | Evara/Memorial 只证明入口可深化                                   | 可核查事实+推断  | B31（45% 自动化、等待降 98%）、B32（12 中心合并、service level+30%）                        | 厂商客户案例，E3；不外推为标准化产品                           |
| 7.5 反例        | Phreesia 长尾依赖 EHR 集成与渠道，不可直接复制                    | 可核查事实+推断  | B20（FY2026 10-K，1.8 亿次 visits）、B44（VoiceAI）                                         | 厂商披露口径，独立于 Talkdesk 案例                             |
| 8.1 客户价值    | 年化 gross value 369,264 美元                                     | 模型输出         | 六项价值公式，参数见 F.2 与附录 D 表 D-1                                                    | 模型输出，不是客户已实现金额；软节省单列                       |
| 8.2 商业价值    | 目标 ACV 105,000 美元、ARR 只计可重复部分                         | 模型假设         | 8 座位×180×12 + platform 24,000 + 60,000×1.2                                                | 规划中点；成本与收费区间为假设                                 |
| 8.3 SAM/SOM     | 窄口径收敛后三年 SOM 约 504–522 万美元                            | 模型输出         | 23.55 亿×42.25%×35%×1.5%（top-down）与 48 客户×105,000（bottom-up）                         | 35%、1.5%、48 客户均为\[模型假设\]，只作规划边界               |
| 8.4 敏感性      | 最敏感假设是 automation completion rate                           | 模型输出         | 表 8-5，各假设 ±30% 复算                                                                    | 相对排序稳健，绝对值依赖客户基线                               |
| 10.4 同口径打分 | P1 加权 3.30 第一，但与 P3/P4 仅差 0.20                           | 分析模型输出     | 表 10-8 五档锚点、表 10-9 调档、表 10-11 验算                                               | 0.20 来自未被客户案例证实的「入口归属」判断                    |
| 10.5 结论       | P1 需验证，P3/P4 并入 P1，其余放弃独立立项                        | 分析判断         | 表 10-12 规则 + 表 10-6 双确定性                                                            | 未执行 kill test 的 P5/P6 不得给可下注结论                     |
| 12.3 记分卡     | 3.30 落在有条件投区间                                             | 分析模型输出     | 表 12-3，与 10.4 同口径                                                                     | 有条件 Go，不支持无条件 Go                                     |
| 13.2 No-Go      | 五条阈值任一触发即停止产品化                                      | 规划门槛（假设） | 8 周 POC 设计，见 8.5/表 8-6                                                                | 阈值为内部规划值，非行业公开标准                               |

## F.2 模型参数取值理由

表 F-2 回答：8.1 价值模型与 8.2 商业模型的每个基线参数取什么值、有无公开锚点、为什么这样取、POC 如何替换。

| **参数**                       | **基线值**                   | **公开锚点**                                                             | **取值理由**                                                      | **性质与替换**                                             |
|--------------------------------|------------------------------|--------------------------------------------------------------------------|-------------------------------------------------------------------|------------------------------------------------------------|
| 年 visits                      | 120,000                      | 无单一公开值                                                             | 取表 7-1「年数万到数十万 visits」的中位规划值，代表单一中型集团   | \[模型假设\]；从 EHR/PM 导出 12 个月实际 encounters        |
| billable claims                | 126,000                      | 无                                                                       | visits×1.05，假设每次就诊平均 1.05 笔可计费 claim                 | \[模型假设\]；按 claim 系统实际去重计数                    |
| registration 相关交互          | 100,000                      | 无                                                                       | visits×83.3%，假设约 83% 就诊触发至少一次登记交互                 | \[模型假设\]；合并电话/短信/portal/kiosk 事件去重          |
| automation completion rate     | 60%                          | B31（Evara 45% 自动化）作参照上限                                        | 取 60% 为改进目标，高于现有案例 45%，留 POC 验证空间              | \[模型假设\]；8.5 的 8 周目标为 ≥50%，最敏感变量           |
| fully loaded labor cost        | 32 美元/小时                 | 无直接公开值                                                             | 含工资、福利、税费、管理摊销的规划口径，量级参照美国医疗行政岗位  | \[模型假设\]；用客户 payroll 与 benefits 数据替换          |
| LEP visits 占比                | 12%                          | 公开个人口径 8.4%、家庭口径 4.2%（见 F.3）                               | 12% 高于全国平均，是对 safety-net/FQHC 滩头客户的保守上调         | \[模型假设\]；按 EHR 语言字段与 interpreter 发票计算       |
| no-show 率                     | 8%                           | B39 + F.3：MGMA primary care 5–8%，农村网络研究实测 8%                   | 取公开区间上沿，契合电话量集中的中型集团                          | 有公开锚点；按 EHR appointment status 计算                 |
| registration-related denial 率 | 2.5%                         | F.3：Kodiak 报告 2025 中位 final denial 2.5%→2.7%；11.6 说明口径不可统一 | 取中位基线 2.5%，仅覆盖身份/资格/授权类可预防拒付                 | 有公开锚点；按 denial reason code 筛选                     |
| 平均 claim 金额                | 160 美元                     | 无可直接比较的公开口径                                                   | 取门诊单次 claim 的规划值，量级与 99214 类 visit collections 相当 | \[模型假设\]；按过去 12 个月 allowed/expected payment 替换 |
| contribution margin            | 45 美元/次                   | 无                                                                       | 单次恢复空位的毛利规划值                                          | \[模型假设\]；用客户实际 margin 替换                       |
| interpreter 单价               | 1.25 美元/分钟               | F.3：AAFP/PMC 门诊口译综述给 1.25–3.00 美元/分钟                         | 取公开区间下限，对应常规语种按量合约价                            | 有公开锚点；以实际合同和发票为准                           |
| 自动化节省分钟                 | 8→5 分钟                     | 无                                                                       | 每次交互节省 3 分钟的规划值                                       | \[模型假设\]；shadow mode 人机对比测 AHT                   |
| eligibility 异常返工           | 14,400 次；12 分钟；减少 40% | B19（46% 最耗时）定性支持                                                | 异常量=交互量×14.4%，改进 40% 为规划值                            | \[模型假设\]；按异常队列与处理分钟替换                     |
| denial 可避免比例              | 30%                          | F.3：Premier 报告约 180 亿美元 adjudication 支出可避免                   | 取 30% 为可预防份额的保守值                                       | \[模型假设\]；需原因码与回款确认                           |
| 目标 ACV                       | 105,000 美元                 | 无                                                                       | 保守中点，低于公式合计 113,280 美元                               | \[模型假设\]；由 POC 定价测试替换                          |
| hosting/AI/telephony 成本      | ACV 的 22%                   | 无                                                                       | 对应 gross margin 约 78%，规划按 70% 保守管理                     | \[模型假设\]；按实际云与通话账单替换                       |
| CAC / implementation           | 45,000 / 35,000 美元         | 无                                                                       | 含销售、售前、解决方案工程分摊；setup fee 规划 25,000             | \[模型假设\]；按客户实际获客与交付成本替换                 |

## F.3 本次新增可核查来源

表 F-3 回答：为模型参数与第 7 章判断新增的公开来源、链接、访问日与支撑项。链接均为公开页面，访问日 2026-12-15。

| **来源**                                                                             | **链接**                                                                                  | **证据等级**        | **支撑项**                                                                                                        | **与报告取值的关系**                                                           |
|--------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------|---------------------|-------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|
| AAFP/PMC：Medical Interpreters in Outpatient Practice（Fang 等，J Am Board Fam Med） | https://pmc.ncbi.nlm.nih.gov/articles/PMC5758324/pdf/0160070.pdf                          | E1（peer-reviewed） | 电话口译典型成本 1.25–3.00 美元/分钟；VRI 1.95–3.49 美元/分钟                                                     | 报告取 1.25，为公开区间下限；参数从\[模型假设\]升级为有公开锚点                |
| PMC：Cancer care disparities among patients with LEP（2025 综述，含 ACS 人口口径）   | https://pmc.ncbi.nlm.nih.gov/articles/PMC12606142/                                        | E1（peer-reviewed） | 美国 5 岁以上人口 LEP 占 8.4%（2,630 万/3.134 亿）；LEP 家庭占 4.2%                                               | 报告 12% 高于全国口径，为 FQHC/safety-net 保守上调，维持\[模型假设\]并写明差距 |
| PMC：Distance Matters — No-Shows in a Rural Provider Network                         | https://pmc.ncbi.nlm.nih.gov/articles/PMC11149957                                         | E1（peer-reviewed） | 大型农村医疗网络实测 no-show 率 8%                                                                                | 与报告 8% 一致；另 MGMA 口径 primary care 5–8%、专科 8–12%                     |
| Kodiak Solutions 医院财务基准（经行业报告转述）                                      | https://www.gii.tw/report/moi2072696-united-states-practice-management-system-market.html | E2（行业转述）      | 美国医院中位 final denial rate 由 2024 年 2.5% 升至 2025 年 2.7%；Premier 估约 180 亿美元 adjudication 支出可避免 | 支持 denial 2.5% 基线与 30% 可避免比例；转述来源，正式引用宜回溯 Kodiak 原报告 |

口径说明：E1/E2 分级沿用附录 B.1 与 E.4 定义；F.3 来源仅用于给既有取值补公开锚点或说明差距，未改动正文任何数值。凡公开口径与报告取值不一致者（LEP 12%、automation 60%），均保留\[模型假设\]标注并说明理由，不伪装成公开事实。
