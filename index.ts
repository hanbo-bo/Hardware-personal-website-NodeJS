import express, { Request, Response } from "express";
// 使用 import 代替 require，并将变量名改为 nodeFetch 避开冲突
const nodeFetch = require("node-fetch");
import cors from "cors"; // 1. 引入 cors

const app = express();
app.use(
  cors({
    origin: "*", // 允许所有来源
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// ================= 配置区 =================
const APP_ID = "cli_a9312afb24795bdb";
const APP_SECRET = "o4rCcs2EKsItYioOm1AZoc7gRLyAOFQd";
const TARGET_USER_ID = "ou_7619dd5fd76e7d434e36bfa0f36eb2c9"; // 接收人的专属ID

app.use(express.json());

// ==========================================

async function getTenantAccessToken(): Promise<string> {
  const res = await nodeFetch(
    "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal",
    {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        app_id: APP_ID,
        app_secret: APP_SECRET,
      }),
    }
  );
  const data: any = await res.json();
  return data.tenant_access_token;
}

app.get("/api/test", (req, res) => {
  res.json({ message: "接口路径通了！" });
  return 123;
});
// 明确给 req 和 res 指定 Express 的类型
app.post("/api/submit-form", async (req: Request, res: Response) => {
  const { name, phone, product } = req.body;
  console.log("收到前端数据:", req.body);
  // 先不调飞书，直接给前端返回成功
  res.status(200).json({ success: true, message: "后端收到了！" });
  // try {
  //   const token = await getTenantAccessToken();
  //   if (!token) throw new Error("获取飞书 Token 失败");

  //   // 发送消息
  //   const msgRes = await nodeFetch(
  //     "https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id",
  //     {
  //       method: "POST",
  //       headers: {
  //         Authorization: `Bearer ${token}`,
  //         "Content-Type": "application/json; charset=utf-8",
  //       },
  //       body: JSON.stringify({
  //         receive_id: TARGET_USER_ID,
  //         msg_type: "text",
  //         content: JSON.stringify({
  //           text: `🚨【10万火急】大宗采购询盘\n客户：${name}\n电话：${phone}\n产品：${product}`,
  //         }),
  //       }),
  //     }
  //   );
  //   const msgData: any = await msgRes.json();
  //   const messageId = msgData.data?.message_id;

  //   if (messageId) {
  //     // 发起加急
  //     await nodeFetch(
  //       `https://open.feishu.cn/open-apis/im/v1/messages/${messageId}/urgent_app?user_id_type=open_id`,
  //       {
  //         method: "PATCH",
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //           "Content-Type": "application/json; charset=utf-8",
  //         },
  //         body: JSON.stringify({
  //           user_id_list: [TARGET_USER_ID],
  //         }),
  //       }
  //     );
  //   }

  //   res
  //     .status(200)
  //     .json({ success: true, message: "已通过飞书最高优先级通知业务经理" });
  // } catch (error) {
  //   console.error("飞书通讯发生错误:", error);
  //   res.status(500).json({ success: false, message: "服务器错误" });
  // }
});

app.listen(3000, () => {
  console.log("🚀 高级别 TypeScript 接线员已上线！");
});
