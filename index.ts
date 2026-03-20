import express, { Request, Response } from "express";
// 使用 import 代替 require，并将变量名改为 nodeFetch 避开冲突
const nodeFetch = require("node-fetch");
import axios from "axios"; // 1. 引入 axios
import cors from "cors"; // 1. 引入 cors

const app = express();
app.use(
  cors({
    origin: "*", // 允许所有来源
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ================= 配置区 =================
const APP_ID = "cli_a9312afb24795bdb";
const APP_SECRET = "o4rCcs2EKsItYioOm1AZoc7gRLyAOFQd";
const TARGET_USER_ID = "ou_7619dd5fd76e7d434e36bfa0f36eb2c9"; // 接收人的专属ID

app.use(express.json());
// ==========================================

async function getTenantAccessToken() {
  const url =
    "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal";
  const response = await axios.post(url, {
    app_id: APP_ID,
    app_secret: APP_SECRET,
  });
  // Axios 的数据在 .data 属性里
  return response.data.tenant_access_token;
}

async function saveToFeishuTable(data: any) {
  const { name, phone, product, message } = data;

  // 1. 获取租户 Token（你应该已经有这个逻辑了，复用它）
  const tenant_access_token = await getTenantAccessToken();
  const APP_TOKEN = "S3Lxb6jdIac89Ss2XB9cejX8nVh";
  const TABLE_ID = "tbl9rdS2bE2fDSrJ";
  const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`;
  await axios.post(
    url,
    {
      fields: {
        客户名称: name, // 必须叫“客户名称”，不能叫“姓名”
        联系电话: phone, // 必须叫“联系电话”，不能叫“电话”
        所属行业: product, // 假设你想把产品放这里
        联系人: name, // 或者根据你的需要映射
        留言: message,
        创建时间: Date.now(),
      },
    },
    {
      headers: { Authorization: `Bearer ${tenant_access_token}` },
    }
  );
}
app.get("/api/test", (req, res) => {
  res.json({ message: "接口路径通了！" });
  return 123;
});
// 明确给 req 和 res 指定 Express 的类型
app.post("/api/submit-form", async (req: Request, res: Response) => {
  console.log("--- 收到前端请求 ---", req.body);
  const { name, phone, product, message = "暂无补充" } = req.body;
  try {
    // 1. 获取 Token
    const token = await getTenantAccessToken();
    console.log("✅ 飞书 Token 获取成功");

    // 2. 发送消息
    const msgRes = await axios.post(
      "https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id",
      {
        receive_id: TARGET_USER_ID,
        msg_type: "text",
        content: JSON.stringify({
          text: `🚨【新线索】\n姓名：${name}\n电话：${phone}\n产品：${product}\n补充：${message}`,
        }),
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const messageId = msgRes.data.data?.message_id;
    console.log("✅ 消息发送成功，ID:", messageId);

    // 3. 发起加急 (Buzz)
    if (messageId) {
      await axios.patch(
        `https://open.feishu.cn/open-apis/im/v1/messages/${messageId}/urgent_app?user_id_type=open_id`,
        { user_id_list: [TARGET_USER_ID] },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log("🚀 飞书加急指令已发出");
    }
    // 动作 2：存入飞书多维表格 (方案二)
    await saveToFeishuTable({ name, phone, product, message });

    res.status(200).json({ success: true, message: "通知已送达飞书" });
  } catch (error: any) {
    // Axios 的错误对象包含 response 信息，非常方便调试
    const status = error.response?.status || 500;
    const errorData = error.response?.data || error.message;

    console.error("❌ 飞书调用失败，状态码:", status);
    console.error("错误详情:", JSON.stringify(errorData));

    res.status(status).json({ success: false, error: errorData });
  }
});

app.listen(3000, () => {
  console.log("🚀 高级别 TypeScript 接线员已上线！");
});
