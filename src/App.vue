<template>
  <div class="app-root" :class="{ 'dark-mode': isDarkMode }">
  <!-- 固定頂部：Logo + Header Bar -->
  <div class="top-section">
    <div class="logo-bar">
      <img src="/logo.png" alt="金兆鎔" class="logo-img-center" @error="e => e.target.style.display='none'" />
    </div>
    <div class="app-header" :class="{ 'dark-mode': isDarkMode }">
      <div class="header-title">T100表單資訊及簽核狀態查詢系統</div>
      <div class="header-welcome">
        <span v-if="currentUserName">歡迎，{{ currentUserName }}</span>
        <span v-if="queryCount > 0" class="query-count">｜累積查詢 {{ queryCount }} 次</span>
      </div>
    </div>
  </div>

  <!-- 主要內容區（統一寬度） -->
  <div class="page-body">

  <div class="query-ai-row">
    <!-- 左側：表單查詢 -->
    <div class="form-query" :class="{ 'dark-mode': isDarkMode }">
      <div class="query-form query-form-col">
        <h4>表單查詢</h4>
        <!-- 第一排：表單類型、單號 -->
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">表單類型：</label>
            <select v-model="formType" required class="form-input query-input">
              <option v-for="type in formTypes" :value="type.no">{{ type.docName }}</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">單號：</label>
            <input v-model="formNumber" @blur="formatFormNumber" placeholder="可輸入單號" maxlength="20" class="form-input query-input" />
          </div>
        </div>
        <!-- 第二排：申請者姓名 -->
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">申請人：</label>
            <input v-model="applicantName" placeholder="可輸入申請者姓名" maxlength="20" class="form-input query-input" />
          </div>
        </div>
        <!-- 第三排：供應商、商品 -->
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">供應商：</label>
            <input v-model="supplyerName" placeholder="可輸入供應商" maxlength="30" class="form-input query-input" />
          </div>
          <div class="form-group">
            <label class="form-label">商品：</label>
            <input v-model="goods" placeholder="可輸入商品" maxlength="30" class="form-input query-input" />
          </div>
        </div>
        <!-- 第四排：起始日期、結束日期 -->
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">起始日期：</label>
            <input type="date" v-model="startDate" class="form-input query-input" />
          </div>
          <div class="form-group">
            <label class="form-label">結束日期：</label>
            <input type="date" v-model="endDate" class="form-input query-input" />
          </div>
        </div>
        <!-- 第五排：查詢button -->
        <div class="form-row">
          <div class="form-group btn-group">
            <button @click="queryApplicant" :disabled="loading" class="form-btn">查詢</button>
            <span class="error" v-if="formError">{{formError}}</span>
          </div>
        </div>
      </div>
    </div>
    <!-- 右側：AI表單查詢 -->
    <div class="form-query" :class="{ 'dark-mode': isDarkMode }">
      <div class="query-form query-form-col">
        <h4>AI表單查詢</h4>
        <div class="form-row">
          <textarea
            v-model="aiPrompt"
            class="ai-textbox"
            placeholder="請輸入查詢需求，例如：查詢某某某近一個月的採購單商品"
            rows="8"
          ></textarea>
        </div>
        <div class="form-row">
          <div class="form-group btn-group">
            <button @click="queryByAI" :disabled="loading" class="form-btn">AI查詢</button>
            <span class="error" v-if="aiError">{{aiError}}</span>
          </div>
      </div>
    </div>
      <!-- 查詢中動畫 -->
      <div v-if="loading" class="loading-spinner">
        查詢中...
      </div>
    </div>
  </div>

  <!-- 查詢結果與簽核狀態表格 -->
  <div class="form-result" :class="{ 'dark-mode': isDarkMode }">
    <!-- 第二個框：查詢結果 -->
    <div v-if="masterList.length > 0" class="result-section">
      <h3>查詢結果</h3>
      <table class="result-table">
        <thead>
          <tr>
            <th>單號</th>
            <th>申請人</th>
            <th>申請日期</th>
            <th>供應商</th>
            <th>表單狀態</th>
            <th>申請明細</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, idx) in masterList" :key="item.單號">
            <td>
              <a href="#" @click.prevent="querySignStatus(item.單號)">{{ item.單號 }}</a>
            </td>
            <td>{{ item.姓名 }}</td>
            <td>{{ item.申請日期 }}</td>
            <td>{{ item.供應商 }}</td>
            <td>{{ item.表單狀態 }}</td>
            <td>
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>項次</th>
                    <th>料件編號</th>
                    <th>品名</th>
                    <th>規格</th>
                    <th>數量</th>
                    <th>備註</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="detail in (item.明細 || [])" :key="detail.項次">
                    <td>{{ detail.項次 }}</td>
                    <td>{{ detail.料件編號 }}</td>
                    <td>{{ detail.品名 }}</td>
                    <td>{{ detail.規格 }}</td>
                    <td>{{ detail.數量 }}</td>
                    <td class="left-align">{{ detail.備註 }}</td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 第三個框：單號簽核狀態（獨立 approval-section 和 approval-table） -->
    <div v-if="signStatus.length > 0" class="approval-section">
      <h3>表單簽核狀態查詢結果 (共 {{ signStatus.length }} 筆)</h3>
      <table class="approval-table">
        <thead>
          <tr>
            <th>序號</th>
            <th>表單類型</th>
            <th>單號</th>
            <th>申請人</th>
            <th>提交時間</th>
            <th>流程狀態</th>
            <th>審核流程</th>
            <th>附件</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in signStatus" :key="index">
            <td>{{ index + 1 }}</td>
            <td>{{ item.formType }}</td>
            <td>{{ item.formNumber }}</td>
            <td>{{ item.approvers[0].name }}</td>
            <td>{{ item.formTime }}</td>
            <td>{{ item.processStatus }}</td>
            <td>
              <table class="approvers-table">
                <thead>
                  <tr>
                    <th>處理者</th>
                    <th>處理時間</th>
                    <th>狀態</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(approver, aIndex) in item.approvers" :key="aIndex">
                    <td>{{ approver.name }}</td>
                    <td>{{ approver.processTime }}</td>
                    <td>{{ approver.status }}</td>
                  </tr>
                </tbody>
              </table>
            </td>
            <td class="attachment-cell">
              <div v-if="attachmentsMap[item.formNumber]">
                <div v-if="attachmentsMap[item.formNumber].length === 0" class="no-attachment">無附件</div>
                <div v-for="(att, aIdx) in attachmentsMap[item.formNumber]" :key="aIdx">
                  <a v-if="permissionsMap[item.formNumber]"
                     href="#"
                     @click.prevent="previewFile(att['檔案路徑'], att['檔案名稱'], item.formNumber)">{{ att['檔案名稱'] }}</a>
                  <span v-else class="no-permission-attachment" title="您沒有權限檢視此附件">🔒 {{ att['檔案名稱'] }}</span>
                </div>
              </div>
              <div v-else class="no-attachment">-</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  </div> <!-- /page-body -->
  </div> <!-- /app-root -->
</template>

<script>
import { ref, onMounted } from 'vue';
import axios from 'axios';

export default {
  setup() {
    const formTypes = [
      { no: 1, docName: "請購單" },
      { no: 2, docName: "採購單" },
      { no: 3, docName: "收貨單" },
      { no: 4, docName: "入庫單" }
    ];
    const formType = ref(1);
    const formNumber = ref('');
    const applicantName = ref('');
    const supplyerName = ref('');
    const goods = ref('');
  const masterList = ref([]);
  const signStatus = ref([]);
  const attachmentsMap = ref({});
  const permissionsMap = ref({});
  const formError = ref('');
  const aiError = ref('');
    const loading = ref(false);
    const isDarkMode = ref(false);

    // 從 URL 取得 BPM 登入者（token 方式，避免明碼）
    const params = new URLSearchParams(window.location.search);
    const currentUserId = ref('');
    const currentUserName = ref('');

    // 累積查詢次數（全域，存於 server）
    const queryCount = ref(0);

    const fetchQueryCount = async () => {
      try {
        const res = await fetch('/api/query-count');
        const data = await res.json();
        if (data.success) queryCount.value = data.count;
      } catch (_) {}
    };

    const incrementQueryCount = async () => {
      try {
        const res = await fetch('/api/query-count/increment', { method: 'POST' });
        const data = await res.json();
        if (data.success) queryCount.value = data.count;
      } catch (_) {}
    };

    // 日期預設
    const today = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(today.getMonth() - 3);
    const formatDate = d => d.toISOString().slice(0, 10);
    const startDate = ref(formatDate(lastMonth));
    const endDate = ref(formatDate(today));

    
     // 檢測深色模式
    const checkDarkMode = () => {
      isDarkMode.value = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    };

    onMounted(async () => {
      checkDarkMode();
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', checkDarkMode);
      fetchQueryCount(); // 載入全域查詢次數

      // 用 token 換取使用者資訊（token 一次性，換完即清除 URL）
      const token = params.get('token');
      if (token) {
        try {
          const res = await fetch(`/api/validate-token?token=${encodeURIComponent(token)}`);
          const data = await res.json();
          if (data.success) {
            currentUserId.value = data.userId;
            currentUserName.value = data.userName;
          }
        } catch (e) {
          console.error('token 驗證失敗', e);
        }
        // 不論成功或失敗，清掉 URL 上的 token
        window.history.replaceState({}, '', window.location.pathname);
      }
    });

    const formatFormNumber = () => {
      // 只允許輸入單一張表單號碼
      let nums = formNumber.value.replace(/\s+/g, '').toUpperCase();
      // 只取第一筆（逗號分隔）
      nums = nums.split(',').filter(n => n)[0] || '';
      formNumber.value = nums;
    };

    // 查詢申請者主檔與明細
    const queryApplicant = async () => {
      formError.value = '';
      aiError.value = '';
      masterList.value = [];
      signStatus.value = [];
      attachmentsMap.value = {};
      permissionsMap.value = {};

      // 日期必填且差距不可超過31天
      if (!startDate.value || !endDate.value) {
        formError.value = '請選擇起始日期與結束日期';
        return;
      }

      const start = new Date(startDate.value);
      const end = new Date(endDate.value);
      const diff = (end - start) / (1000 * 60 * 60 * 24);
      if (diff < 0) {
        formError.value = '結束日期不可早於起始日期';
        return;
      }
      if (diff > 93) {
        formError.value = '日期區間不可超過93天';
        return;
      }
      // 其他條件檢查
      if (!formType.value) {
        formError.value = '請選擇表單類型';
        return;
      }
      if (!formNumber.value && !applicantName.value && !supplyerName.value && !goods.value) {
        formError.value = '請至少輸入單號、申請者姓名、供應商、商品其中一項';
        return;
      }
      loading.value = true;
      try {
        const res = await axios.post('/api/form-query-by-applicant', {
          formTypeId: formType.value,
          formNumber: formNumber.value,
          applicantName: applicantName.value,
          supplyerName: supplyerName.value,
          goods: goods.value,
          startDate: startDate.value,
          endDate: endDate.value
        });
        if (res.data.success) {
          masterList.value = res.data.data;
          incrementQueryCount();
        } else {
          formError.value = res.data.message;
        }
      } catch (e) {
        formError.value = '查詢失敗';
      } finally {
        loading.value = false;
      }
    };

    // 查詢單號簽核狀態
    const querySignStatus = async (docNo) => {
      loading.value = true;
      signStatus.value = [];
      attachmentsMap.value = {};
      permissionsMap.value = {};
      formError.value = '';
      // 依 docNo 的第6碼+1 設定 formTypeId
      if (docNo && docNo.length >= 6 && !isNaN(parseInt(docNo[5], 10))) {
        formType.value = parseInt(docNo[5], 10) + 1;
      }

      // 預先查詢 ReadAttachment 群組（只查一次，群組成員可讀所有附件）
      let globalReadPermission = false;
      if (currentUserId.value) {
        try {
          const groupRes = await fetch('/api/check-read-attachment-group', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUserId.value })
          });
          const groupData = await groupRes.json();
          globalReadPermission = !!groupData.inGroup;
        } catch { globalReadPermission = false; }
      }

      try {
        const res = await axios.post('/api/form-query', {
          formTypeId: formType.value,
          formNumber: docNo
        });
        if (res.data.success) {
          signStatus.value = Array.isArray(res.data.data)
            ? res.data.data
            : [res.data.data];
          incrementQueryCount();
          // 查詢每個單號的附件及權限
          await Promise.all(
            signStatus.value.map(async (item) => {
              try {
                const attRes = await axios.post('/api/form-attachments', { docNo: item.formNumber });
                attachmentsMap.value[item.formNumber] = attRes.data.success ? attRes.data.data : [];
              } catch {
                attachmentsMap.value[item.formNumber] = [];
              }
              if (globalReadPermission) {
                // ReadAttachment 群組成員直接放行，不需逐表單查詢
                permissionsMap.value[item.formNumber] = true;
              } else if (currentUserId.value || currentUserName.value) {
                try {
                  const permRes = await fetch('/api/check-attachment-permission', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      userId: currentUserId.value,
                      userName: currentUserName.value,
                      docNo: item.formNumber
                    })
                  });
                  const permData = await permRes.json();
                  permissionsMap.value[item.formNumber] = !!permData.allowed;
                } catch {
                  permissionsMap.value[item.formNumber] = false;
                }
              } else {
                // 未登入者一律鎖定
                permissionsMap.value[item.formNumber] = false;
              }
            })
          );
        } else {
          formError.value = res.data.message;
        }
      } catch (err) {
        formError.value = "查詢失敗: " + (err.response?.data?.message || err.message);
      } finally {
        loading.value = false;
      }
    };

    const previewFile = async (filePath, fileName, docNo) => {
      try {
        const res = await fetch('/api/create-preview-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUserId.value, userName: currentUserName.value, docNo, filePath, logicalName: fileName })
        });
        const data = await res.json();
        if (data.success) {
          window.open(`/api/file-preview?token=${encodeURIComponent(data.token)}`, '_blank');
        } else {
          alert('無存取權限');
        }
      } catch (e) {
        console.error('preview token 取得失敗', e);
      }
    };

    const aiPrompt = ref('');
    const aiResult = ref('');
//    const error = ref('');

    const queryByAI = async () => {
      aiError.value = '';
      formError.value = '';
      masterList.value = [];
      signStatus.value = [];
      attachmentsMap.value = {};
      permissionsMap.value = {};

      if (!aiPrompt.value.trim()) {
        aiError.value = '請輸入查詢需求';
        return;
      }
      loading.value = true;
      try {
        const res = await axios.post('/api/form-query-by-openai', {
          userQuery: aiPrompt.value
        });
        console.log('AI查詢回傳', res.data);
        if (res.data.success && res.data.data) {
          // 只取 res.data.data
          masterList.value = Array.isArray(res.data.data.data) ? res.data.data.data : [res.data.data.data];
          incrementQueryCount();
          console.log('masterList.value', masterList.value);
        } else {
          aiError.value = res.data.message;
        }
      } catch (e) {
        aiError.value = 'AI 查詢失敗: ' + e.message;
      } finally {
        loading.value = false;
      }
    };

    return {
      isDarkMode,
      formTypes,
      formType,
      formNumber,
      applicantName,
      supplyerName,
      goods,
      startDate,
      endDate,
      formError,
      aiError,
      loading,
      masterList,
      signStatus,
      attachmentsMap,
      permissionsMap,
      aiPrompt,
      queryApplicant,
      querySignStatus,
      queryByAI,
      currentUserId,
      currentUserName,
      queryCount,
      previewFile,
    };
  }
};
</script>


<style scoped>
.query-ai-row {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: flex-start;
  gap: 40px;
  width: 100%;
  margin: 0 0 20px 0;
  flex-wrap: wrap;
}

/* ===== 整頁根容器 ===== */
.app-root {
  min-height: 100vh;
  background-color: #f9f9f9;
  color: #213547;
}

.app-root.dark-mode {
  background-color: #1a1a1a;
  color: #e0e0e0;
}

/* ===== 固定頂部區塊 ===== */
.top-section {
  position: sticky;
  top: 0;
  z-index: 100;
}

.logo-bar {
  background: #f9f9f9;
  text-align: center;
  padding: 6px 0 4px;
  border-bottom: 1px solid #e0e0e0;
}

.dark-mode .logo-bar {
  background: #fff;
  border-bottom-color: #ccc;
}

.dark-mode .page-body {
  background-color: #1a1a1a;
}

.logo-img-center {
  height: 48px;
  max-width: 240px;
  object-fit: contain;
}

.app-header {
  display: flex;
  align-items: center;
  background: #1a73e8;
  color: #fff;
  padding: 3px 16px;
  min-height: 22px;
}

.app-header.dark-mode {
  background: #0d47a1;
}

.header-title {
  flex: 1 1 auto;
  text-align: center;
  font-size: 1.1rem;
  font-weight: bold;
  letter-spacing: 1px;
}

.header-welcome {
  flex: 0 0 auto;
  text-align: right;
  font-size: 0.88rem;
  white-space: nowrap;
}

.query-count {
  opacity: 0.85;
  font-size: 0.82rem;
}

/* ===== 主內容統一寬度 ===== */
.page-body {
  width: 98%;
  margin: 0 auto;
}


.form-query h4 {
  text-align: center;
  margin: 4px 0 8px;
}

.result-section h3,
.approval-section h3 {
  background: #1a73e8;
  color: #fff;
  text-align: center;
  margin: -5px -5px 8px -5px;
  padding: 6px 12px;
  border-radius: 3px 3px 0 0;
  font-size: 1rem;
  font-weight: bold;
}

.dark-mode .result-section h3,
.dark-mode .approval-section h3 {
  background: #0d47a1;
}

.form-query {
  flex: 1 1 380px;
  min-width: 340px;
  max-width: 550px;
  margin-top: 3px;
  font-size: 1rem;
}

.query-form-col {
  display: flex;
  flex-direction: column;
/*  align-items: center;*/
  gap: 10px;
  width: 550px;
  margin: 10px auto 10px auto; 
  padding-top: 10px;
}

.form-row {
  display: flex;
  flex-direction: row;
  width: 95%;
  gap: 10px;
  justify-content: flex-start;
}

.form-row:last-of-type {
  justify-content: left;
}

.form-group {
  display: flex;
  align-items: center;
  margin-bottom: 0;
}

.form-label {
  width: 90px;
  min-width: 90px;
  text-align: left;
  margin-left: 8px;
  margin-right: 8px;
}

.form-input,
.query-input {
  width: 150px;
  min-width: 140px;
  max-width: 150px;
  height: 28px;
  text-align: left;
  box-sizing: border-box;
  margin-left: 1px;
}

.btn-group {
  display: flex;
  flex-direction: column; /* 垂直排列，讓錯誤顯示在按鈕下方 */
  align-items: center;    /* 置中 */
  justify-content: center;
  width: 100%;
}

.form-btn {
  height: 28px;
  width:30%;
  background: #2d8cf0;
  color: #fff;
  border: none;
  border-radius: 4px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: background 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ai-textbox {
  width: 95%;
  min-height: 80px;
  resize: vertical;
  padding: 8px;
  margin-left: 12px;
  margin-bottom: 2px;
  border-radius: 4px;
  border: 1px solid #888;
  background-color: #fff;
  color: #213547;
}

.dark-mode .ai-textbox {
  background-color: #2d2d2d;
  color: #e0e0e0;
  border-color: #555;
}

.error {
  color: #ff4444;
  margin-top: 6px;
  font-size: 0.95rem;
  text-align: center;   /* 與按鈕置中對齊 */
  display: block;       /* 確保換行顯示 */
}

.loading-spinner {
  margin: 16px 0;
  font-size: 1rem;
  color: #2d8cf0;
  text-align: center;
  letter-spacing: 2px;
}

.form-result {
  width: 100%;
  margin-top: 3px;
  font-size: 1rem;
}

.result-section,
.approval-section {
  width: 100%;
  margin: 5px auto;
  background: #f9f9f9;
  padding: 5px;
  border-radius: 5px;
  transition: background-color 0.3s;
  overflow-x: auto;
}

.result-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 5px;
}

.result-table th,
.result-table td {
  border: 1px solid #ccc;
  padding: 6px 8px;
  text-align: center;
}

.result-table th:nth-child(1),
.result-table td:nth-child(1) {
  width: 130px;
  min-width: 130px;
  max-width: 140px;
  word-break: break-all;
}
.result-table th:nth-child(2),
.result-table td:nth-child(2) {
  width: 60px;
  min-width: 60px;
  max-width: 60px;
}
.result-table th:nth-child(3),
.result-table td:nth-child(3) {
  width: 100px;
  min-width: 100px;
  max-width: 100px;
}
.result-table th:nth-child(4),
.result-table td:nth-child(4) {
  width: 70px;
  min-width: 70px;
  max-width: 70px;
}
.result-table th:nth-child(5),
.result-table td:nth-child(5) {
  width: 80px;
  min-width: 80px;
  max-width: 80px;
}
.result-table th:nth-child(6),
.result-table td:nth-child(6) {
  width: 890px;
  min-width: 890px;
  max-width: 890px;
}

.detail-table {
  width: 98%;
  min-width: 870px;
  max-width: 870px;
  border-collapse: collapse;
  margin: 5 auto;
  table-layout: fixed;
}

.detail-table th,
.detail-table td {
  border: 1px solid #ccc;
  padding: 4px 6px;
  text-align: center;
  font-size: 0.85rem;
  word-break: break-all;
}

.detail-table th {
  background-color: #bddcf7;
}

.detail-table th:nth-child(1),
.detail-table td:nth-child(1) { width: 30px; }
.detail-table th:nth-child(2),
.detail-table td:nth-child(2) { width: 180px; }
.detail-table th:nth-child(3),
.detail-table td:nth-child(3) { width: 200px; }
.detail-table th:nth-child(4),
.detail-table td:nth-child(4) { width: 80px; }
.detail-table th:nth-child(5),
.detail-table td:nth-child(5) { width: 40px; }
.detail-table th:nth-child(6),
.detail-table td:nth-child(6) { width: 350px; text-align: left; }

.result-section {
  background: #f9f9f9;
  padding: 20px;
  border-radius: 5px;
  transition: background-color 0.3s;
}

.result-table {
  width: 98%;
  border-collapse: collapse;
  margin-top: 20px;
}

.result-table th, 
.result-table td {
  border: 1px solid #dddddd;
  padding: 12px;
  text-align: center;
  transition: background-color 0.3s, border-color 0.3s;
}

.result-table th {
  background-color: #bddcf7;
  position: sticky;
  top: 0;
  padding: 6px 8px;
}

.result-table tbody tr:nth-child(odd) {
  background-color: #fdfdfd;
}

.result-table tbody tr:hover {
  background-color: #f0f0f0;
}

.form-query.dark-mode {
  color: #e0e0e0;
  background-color: #121212;
}

.dark-mode .query-form,
.dark-mode .result-section,
.dark-mode .approval-section {
  background-color: #1e1e1e;
}

.dark-mode input,
.dark-mode select {
  background-color: #2d2d2d;
  border-color: #444;
  color: #e0e0e0;
}

.dark-mode .result-table th,
.dark-mode .result-table td,
.dark-mode .approvers-table th,
.dark-mode .approvers-table td {
  border-color: #444;
} 

.dark-mode .result-table th,
.dark-mode .detail-table th,
.dark-mode .approvers-table th {
  background-color: #2a4365;
}

.dark-mode .result-table tbody tr:nth-child(odd) {
  background-color: #252525;
}

.dark-mode .result-table tbody tr:hover {
  background-color: #333;
}

.dark-mode button {
  background-color: #2e7d32;
}

.dark-mode button:disabled {
  background-color: #555;
}

.dark-mode .error {
  color: #ff6b6b;
}

.loading-spinner {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 20px;
  background-color: rgba(255, 255, 255, 0.9);
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  z-index: 1000;
  color: #333;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-spinner::after {
  content: '';
  display: block;
  width: 24px;
  height: 24px;
  border: 4px solid #007bff;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.approval-table {
  width: 98%;
  border-collapse: collapse;
  margin-top: 10px;
  table-layout: fixed;
}

.approval-table th,
.approval-table td {
  border: 1px solid #ccc;
  padding: 6px 8px;
  text-align: center;
}

.approval-table th {
  background-color: #bddcf7;
  position: sticky;
  top: 0;
}

.approval-table th:nth-child(1),
.approval-table td:nth-child(1) {
  width: 40px;
  min-width: 40px;
  max-width: 42px;
  word-break: break-all;
}

.approval-table th:nth-child(2),
.approval-table td:nth-child(2) {
  width: 100px;
  min-width: 100px;
  max-width: 120px;
  word-break: break-all;
}

.approval-table th:nth-child(3),
.approval-table td:nth-child(3) {
  width: 110px;
  min-width: 110px;
  max-width: 130px;
  word-break: break-all;
}

.approval-table th:nth-child(4),
.approval-table td:nth-child(4) {
  width: 60px;
  min-width: 60px;
  max-width: 70px;
  word-break: break-all;
}

.approval-table th:nth-child(5),
.approval-table td:nth-child(5) {
  width: 100px;
  min-width: 100px;
  max-width: 120px;
  word-break: break-all;
}

.approval-table th:nth-child(6),
.approval-table td:nth-child(6) {
  width: 70px;
  min-width: 70px;
  max-width: 80px;
  word-break: break-all;
}

.approval-table th:nth-child(7),
.approval-table td:nth-child(7) {
  width: 280px;
  min-width: 280px;
  max-width: 300px;
  word-break: break-all;
}
.approval-table td:nth-child(7) {
  overflow-x: auto;
}

.approval-table th:nth-child(8),
.approval-table td:nth-child(8) {
  width: 220px;
  min-width: 180px;
  max-width: 260px;
  text-align: left;
  word-break: break-all;
}

.attachment-cell {
  text-align: left;
  vertical-align: top;
  padding: 6px 10px;
}

.attachment-cell a {
  display: block;
  color: #2d8cf0;
  text-decoration: underline;
  cursor: pointer;
  font-size: 0.85rem;
  margin-bottom: 4px;
  word-break: break-word;
  text-align: left;
}

.attachment-cell a:hover {
  color: #1a6cbd;
}

.no-attachment {
  color: #aaa;
  font-size: 0.85rem;
  text-align: left;
}

.no-permission-attachment {
  display: block;
  color: #aaa;
  font-size: 0.85rem;
  margin-bottom: 4px;
  word-break: break-word;
  text-align: left;
  cursor: not-allowed;
  user-select: none;
}

.approval-table tbody tr:nth-child(odd) {
  background-color: #f7faff;
}

.approval-table tbody tr:hover {
  background-color: #e6f0ff;
}

/* 基本樣式 */
.approvers-table {
  table-layout: fixed;
  width: 100%;
  border-collapse: collapse;
}

.approvers-table th,
.approvers-table td {
  border: 1px solid #ccc;
  padding: 4px 6px;
  text-align: center;
  font-size: 0.85rem;
  word-break: break-word; /* 使用 break-word 而不是 break-all */
  overflow-wrap: break-word;
}

.approvers-table th {
  background-color: #bddcf7;
}

/* 明確設定每個欄位的寬度 */
.approvers-table th:nth-child(1),
.approvers-table td:nth-child(1) {
  width: 22% !important;
  min-width: 75px;
}

.approvers-table th:nth-child(2),
.approvers-table td:nth-child(2) {
  width: 53% !important;
  min-width: 90px;
}

.approvers-table th:nth-child(3),
.approvers-table td:nth-child(3) {
  width: 23% !important;
  min-width: 70px;
}
    
/* 確保父容器不會限制寬度 */
.approval-table td:nth-child(7) {
  padding: 10px;
  min-width: 280px;
}

.approval-table td:nth-child(7) > table {
  width: 100%;
}

.dark-mode .approval-table th,
.dark-mode .approval-table td {
  border-color: #444;
}

.dark-mode .approval-table th {
  background-color: #2a4365;
}

.dark-mode .approval-table tbody tr:nth-child(odd) {
  background-color: #252525;
}

.dark-mode .approval-table tbody tr:hover {
  background-color: #333;
}

</style>
