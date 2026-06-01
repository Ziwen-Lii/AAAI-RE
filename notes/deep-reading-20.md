# AAAI-RE 精读 20 篇

生成时间：2026/6/1 18:01:38

## Trustworthy Recommender Systems

- 分类：traditional
- 年份：2024
- 小方向：可信、可解释与公平推荐

这篇文章主要讨论可信推荐系统为什么重要。过去很多推荐系统默认把准确率当成核心指标，但真实系统里还会遇到攻击、脏数据、用户噪声、流行度偏见和群体不公平等问题。作者认为一个可信的推荐系统不只是“推得准”，还要尽量透明、无偏、公平，并且对噪声和攻击有鲁棒性。对我们来说，这篇更像是问题定义的总框架：后面如果要写可信推荐，就可以从它这里引出“准确率以外的目标”。

## ADMM SLIM: Sparse Recommendations for Many Users

- 分类：traditional
- 年份：2020
- 小方向：协同过滤与矩阵分解

这篇文章可以理解为对 SLIM 这一类浅层线性推荐模型的工程化推进。SLIM 的思想是学习一个稀疏的 item-item 权重矩阵，用用户历史交互去线性重构未来偏好，优点是简单、可解释、效果稳定，但原始优化在大规模数据上会比较慢。ADMM SLIM 的重点不是换一个复杂模型，而是把优化问题拆开，让稀疏约束和拟合目标更容易求解。它提醒我们：推荐系统里有些强 baseline 并不深，但只要目标和优化做对，仍然很难被忽视。

## LightGCN: Simplifying and Powering Graph Convolution Network for Recommendation

- 分类：traditional
- 年份：2020
- 小方向：图推荐

LightGCN 这篇文章的核心是做减法。作者发现 NGCF 这类图推荐模型里常见的特征变换、非线性激活并不一定真正有用，甚至会干扰协同过滤信号。于是 LightGCN 只保留用户-物品二部图上的邻居传播，再把不同层的 embedding 加权聚合起来做推荐。这个设计很干净，也解释了为什么推荐里的图学习和普通 GNN 不完全一样：推荐图上的主要信号往往来自交互结构本身，而不是复杂的节点特征变换。

## A Survey on the Fairness of Recommender Systems

- 分类：traditional
- 年份：2022
- 小方向：可信、可解释与公平推荐

这篇文章主要回答一个问题：推荐系统里的“公平”到底指什么。作者把公平拆成用户侧、物品侧和双方共同的公平，也区分单次推荐和长期累积影响。它比较有用的地方在于，不把公平简单等同于“每个人都一样”，而是讨论不同主体之间可能存在冲突，比如提高长尾物品曝光可能会影响用户短期满意度。写论文时，这篇适合用来说明公平不是一个单独指标，而是一组需要和准确率、曝光、长期收益一起权衡的目标。

## A Survey on Large Language Models for Recommendation

- 分类：llm
- 年份：2024
- 小方向：综述与分类框架

这篇综述适合作为 LLM 推荐方向的第一篇入口。它把大语言模型用于推荐大致分成两条线：一类是把 LLM 当作文本表示器，帮助用户、物品或上下文生成更好的特征；另一类是把推荐任务直接改写成语言任务，让模型生成评分、排序、解释或推荐结果。它的价值在于帮我们快速分清“LLM 参与推荐”的位置：到底是做特征、做排序、做生成，还是做交互接口。后面写 related work 时，可以用它来搭整个 LLM4Rec 大框架。

## How Can Recommender Systems Benefit from Large Language Models: A Survey

- 分类：llm
- 年份：2023
- 小方向：综述与分类框架

这篇文章的好处是视角比较工程化。它不是只列举 LLM 推荐论文，而是问 LLM 到底能在推荐系统的哪个环节发挥作用：可以做特征工程，可以做编码器，可以做排序函数，也可以作为对话接口或 agent 控制整个流程。这个 WHERE/HOW 的拆法很适合我们整理方向，因为同样叫 LLM4Rec，有些论文只是拿 LLM 生成文本特征，有些则真的让 LLM 参与决策。读完后更容易判断一篇论文和 ours 的连接点在哪里。

## Recommendation as Language Processing (RLP): A Unified Pretrain, Personalized Prompt and Predict Paradigm (P5)

- 分类：llm
- 年份：2022
- 小方向：生成式推荐与统一任务建模

P5 这篇文章主要提出一个统一范式：把评分预测、序列推荐、直接推荐、解释生成和评论摘要都转成自然语言输入输出，然后用同一个 T5 风格模型来做。它重要的地方不只是用了预训练语言模型，而是把推荐系统里的多种任务放进同一个 text-to-text 框架里。这样做的好处是任务之间可以共享表示，也让推荐模型具备一定的零样本和少样本迁移能力。它可以看作 LLM 推荐之前，生成式推荐开始成型的一篇基础论文。

## TALLRec: An Effective and Efficient Tuning Framework to Align Large Language Model with Recommendation

- 分类：llm
- 年份：2023
- 小方向：指令微调与推荐对齐

TALLRec 这篇文章主要解决一个很实际的问题：大语言模型有很多世界知识，但直接拿来判断用户会不会喜欢某个物品，效果并不稳定。作者把推荐任务改写成指令问答形式，并用少量推荐数据对 LLaMA 做参数高效微调。实验里一个关键现象是，LLM 零样本推荐接近随机，但经过 rec-tuning 后很快能学到用户偏好信号。对我们来说，这篇的启发是：LLM 的语言能力不能自动等价于推荐能力，推荐数据对齐仍然是必要步骤。

## Large Language Models are Zero-Shot Rankers for Recommender Systems

- 分类：llm
- 年份：2023
- 小方向：Prompt 与 zero-shot ranking

这篇文章关注的是 LLM 能不能直接当推荐排序器。作者不是只看最终指标，而是拆开研究几个细节：模型是否理解用户历史的顺序，候选物品的位置是否会影响输出，以及热门物品是否更容易被选中。结论比较冷静：LLM 在合适提示和候选集条件下可以做排序，但会有明显的位置偏差和流行度偏差，需要通过重排、集成或提示设计缓解。它适合放在 LLM reranking 这一小方向里。

## LLMRec: Large Language Models with Graph Augmentation for Recommendation

- 分类：llm
- 年份：2023
- 小方向：LLM 增强协同过滤或图推荐

LLMRec 这篇文章的思路是把 LLM 当成外部知识增强器，而不是直接让 LLM 端到端推荐。推荐系统常见的问题是用户-物品交互稀疏，图结构里很多节点信息不足。作者用 LLM 生成或补充用户、物品的语义描述，再把这些信息放进图增强学习里，让协同信号和语义信号相互补充。它和纯 prompt 推荐不同，更接近“传统推荐模型 + LLM 语义增强”的路线。如果 ours 要强调协同信号，这篇很值得放进相关工作。

## CoLLM: Integrating Collaborative Embeddings into Large Language Models for Recommendation

- 分类：llm
- 年份：2023
- 小方向：LLM 增强协同过滤或图推荐

CoLLM 这篇文章抓住了 LLM 推荐的一个核心矛盾：LLM 懂文本和常识，但不天然懂某个数据集里的协同交互。作者没有只靠物品描述，而是先用传统推荐模型学出用户和物品的协同 embedding，再通过映射模块把这些 embedding 接到 LLM 的输入空间里。这样模型既能利用文本语义，也能看到用户行为里真实存在的偏好模式。它对 ours 的意义在于说明：如果想让 LLM 真正做推荐，协同信号不能被省掉。

## A-LLMRec: Aligning Large Language Models for Recommendation with Collaborative User and Item Modeling

- 分类：llm
- 年份：2024
- 小方向：LLM 增强协同过滤或图推荐

A-LLMRec 这篇文章延续了一个很重要的问题：如何把 LLM 的语义理解能力和推荐系统的用户-物品协同结构对齐。很多 LLM 推荐方法只处理文本，容易忽略用户行为里的群体偏好；而传统协同过滤又缺少自然语言解释和开放知识。A-LLMRec 的价值在于尝试把这两边接起来，让 LLM 不只是读懂物品描述，也能利用用户和物品之间的协同关系。读这篇时可以重点看它怎么构造对齐目标，以及和 CoLLM 的差别。

## Recommender AI Agent: Integrating Large Language Models for Interactive Recommendations

- 分类：llm
- 年份：2023
- 小方向：对话式推荐与 Agent 推荐

这篇文章把推荐系统做成一个 agent，而不是单次输入输出的排序器。LLM 负责理解用户意图、规划步骤和决定调用什么工具；传统推荐模块负责检索、排序或信息查询。这样做的好处是推荐过程可以多轮交互，用户可以不断补充偏好，系统也能在工具之间传递候选集。它给我们的启发是，LLM 在推荐里未必一定要替代推荐模型，更合理的位置可能是做任务规划和交互控制，把多个推荐组件组织起来。

## Large Language Models as Recommender Systems: A Study of Popularity Bias

- 分类：llm
- 年份：2024
- 小方向：LLM 推荐中的偏见、幻觉、效率与可控性

这篇文章很适合作为可信 LLM 推荐的切入点。作者关心的是：LLM 推荐时会不会更倾向于推荐大家都知道的热门物品。这个问题很现实，因为 LLM 的预训练语料本身就更容易覆盖热门实体。文章不仅测试偏差，还讨论了怎么衡量偏差，提出用对数流行度差异来避免一些指标不稳定的问题。它的结论也比较有意思：LLM 不一定比传统 CF 更偏热门，但 prompt 和候选设置会明显影响结果。

## Multimodal Recommender Systems: A Survey

- 分类：vlm
- 年份：2024
- 小方向：多模态推荐综述

这篇综述适合放在 VLM 推荐路线的开头。它把多模态推荐拆成几个核心问题：图像、文本、音频等模态怎么编码，不同模态怎么融合，噪声和稀疏性怎么处理，以及大模态编码器和轻量推荐模型怎么一起训练。它的价值在于把早期多媒体推荐和后来的 VLM 推荐接起来。读这篇时不需要死记所有模型，重点是理解多模态推荐不是简单拼接图片和文本，而是在处理模态语义、用户行为和图结构之间的关系。

## LATTICE: Mining Latent Structures for Multimedia Recommendation

- 分类：vlm
- 年份：2021
- 小方向：多模态图推荐

LATTICE 这篇文章的核心是：多模态特征本身可以形成一种物品之间的结构。比如两件商品在图像风格或文本语义上接近，它们就可能在推荐中互相提供信息。作者不是直接把视觉和文本特征拼到推荐模型里，而是先从多模态特征中挖掘 item-item 图，再和用户-物品交互图结合。它说明多模态推荐的关键不只是“有图像特征”，而是如何把这些特征转成对协同过滤有用的结构。

## BM3: Bootstrap Latent Representations for Multi-modal Recommendation

- 分类：vlm
- 年份：2023
- 小方向：多模态自监督与对比学习

BM3 这篇文章可以看作多模态推荐里比较轻量的一条自监督路线。很多对比学习方法需要设计数据增强、正负样本和跨模态对齐目标，流程会比较复杂。BM3 采用 bootstrap 的思路，让模型在不同视角下生成一致表示，不强依赖大量负样本。它的意义在于给多模态推荐提供了一个相对简单、训练成本较低的 baseline。后面如果我们做实验，BM3 这种方法适合拿来比较“复杂模块到底有没有必要”。

## A Tale of Two Graphs: Freezing and Denoising Graph Structures for Multimodal Recommendation

- 分类：vlm
- 年份：2023
- 小方向：多模态图推荐

FREEDOM 这篇文章很值得精读，因为它不是单纯堆新模块，而是挑战了 LATTICE 之后一个常见假设：多模态 item-item 图一定要动态学习。作者发现，直接冻结由原始多模态特征构建的物品图，效果已经很强；真正更需要处理的是用户-物品交互图里的噪声。因此它提出冻结物品图，同时对交互图做度敏感边剪枝。这个思路对我们很有启发：多模态推荐里，复杂可学习图结构不一定优于稳定、干净的图。

## VIP5: Towards Multimodal Foundation Models for Recommendation

- 分类：vlm
- 年份：2023
- 小方向：VLM / 多模态 foundation model 推荐

VIP5 可以看作 P5 思路在多模态推荐里的延伸。P5 把推荐任务统一成文本到文本，VIP5 进一步把图像信息也放进统一框架里，让模型同时处理视觉、文本和推荐任务。它重要的地方在于把推荐从 ID 或文本序列扩展到多模态输入，适合用来说明为什么 VLM 对推荐有价值。读这篇时重点看它如何表示不同任务，以及图像信息到底是作为辅助特征，还是参与了推荐任务的统一建模。

## Rec-GPT4V: Multimodal Recommendation with Large Vision-Language Models

- 分类：vlm
- 年份：2024
- 小方向：VLM / 多模态 foundation model 推荐

Rec-GPT4V 这篇文章关注一个很直接的问题：既然 GPT-4V 和 LLaVA 能看图，能不能直接拿来做多模态推荐。作者发现直接把多张商品图拼给模型并不一定好，因为图像序列离散、噪声多，而且模型缺少用户偏好领域知识。它提出 Visual-Summary Thought，先让模型为每张图生成视觉摘要，再把摘要和商品标题一起用于推荐推理。这个方法的启发是：VLM 推荐里图像不一定要原样输入，先转成更稳定的语义摘要可能更有效。
