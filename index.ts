const express = require("express");
const fetch = require("node-fetch"); // 确保已安装 node-fetch@2
const app = express();

app.use(express.json());

// ================= 配置区 =================
const APP_ID = "cli_a9312afb24795bdb";
const APP_SECRET = "o4rCcs2EKsItYioOm1AZoc7gRLyAOFQd";
const TARGET_USER_ID = "ou_这里填业务经理的OpenID"; // 接收人的专属ID
// ==========================================

// 核心功能：获取飞书动态访问令牌 (有效期2小时，这里每次请求重新获取以求稳定)
async function getTenantAccessToken() {
  const res = await fetch(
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
  const data = await res.json();
  return data.tenant_access_token;
}

app.post("/api/submit-form", async (req, res) => {
  const { name, phone, product } = req.body;

  try {
    // 1. 获取大门钥匙 (Token)
    const token = await getTenantAccessToken();
    if (!token) throw new Error("获取飞书 Token 失败");

    // 2. 发送一条普通消息给业务经理
    const msgRes = await fetch(
      "https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=open_id",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify({
          receive_id: TARGET_USER_ID,
          msg_type: "text",
          content: JSON.stringify({
            text: `🚨【10万火急】大宗采购询盘\n客户：${name}\n电话：${phone}\n产品：${product}`,
          }),
        }),
      }
    );
    const msgData = await msgRes.json();

    // 获取刚刚发出去的消息的唯一 ID
    const messageId = msgData.data?.message_id;

    if (messageId) {
      // 3. 对刚刚那条消息执行“应用内加急 (Buzz)”
      const buzzRes = await fetch(
        `https://open.feishu.cn/open-apis/im/v1/messages/${messageId}/urgent_app?user_id_type=open_id`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json; charset=utf-8",
          },
          body: JSON.stringify({
            user_id_list: [TARGET_USER_ID], // 指定要加急弹窗的人
          }),
        }
      );
      const buzzData = await buzzRes.json();
      console.log("飞书加急结果:", buzzData.msg);
    }

    res
      .status(200)
      .json({ success: true, message: "已通过飞书最高优先级通知业务经理" });
  } catch (error) {
    console.error("飞书通讯过程发生错误:", error);
    res.status(500).json({ success: false, message: "服务器错误" });
  }
});

app.listen(3000, () => {
  console.log("高级别 API 接线员已上线，随时准备发起飞书加急！");
});
