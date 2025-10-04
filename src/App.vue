<template>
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
          </tr>
        </tbody>
      </table>
    </div>
  </div>  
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
  const formError = ref('');
  const aiError = ref('');
    const loading = ref(false);
    const isDarkMode = ref(false);

    // 日期預設
    const today = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(today.getMonth() - 1);
    const formatDate = d => d.toISOString().slice(0, 10);
    const startDate = ref(formatDate(lastMonth));
    const endDate = ref(formatDate(today));

    
     // 檢測深色模式
    const checkDarkMode = () => {
      isDarkMode.value = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    };

    onMounted(() => {
      checkDarkMode();
      // 監聽系統顏色模式變化
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', checkDarkMode);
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
      signStatus.value = []; // ← 修正這裡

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
      if (diff > 31) {
        formError.value = '日期區間不可超過31天';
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
  formError.value = '';
      // 依 docNo 的第6碼+1 設定 formTypeId
      //let formTypeId = 1;
      if (docNo && docNo.length >= 6 && !isNaN(parseInt(docNo[5], 10))) {
        formType.value = parseInt(docNo[5], 10) + 1;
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
        } else {
          formError.value = res.data.message;
        }
      } catch (err) {
        formError.value = "查詢失敗: " + (err.response?.data?.message || err.message);
      } finally {
        loading.value = false;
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
      aiPrompt,
      queryApplicant,
      querySignStatus,
      queryByAI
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
  max-width: 1200px;
  margin: 0 auto 20px auto;
  flex-wrap: wrap; /* 螢幕太窄時自動換行 */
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
  flex: 1 1 98%;
  margin-top: 3px;
  font-size: 1rem;
}

.result-section,
.approval-section {
  width:98%;
  margin: 5px auto;
  background: #f9f9f9;
  padding: 5px;
  border-radius: 5px;
  transition: background-color 0.3s;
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
  width: 90px;
  min-width: 90px;
  max-width: 110px;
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
  width: 600px;
  min-width: 600px;
  max-width: 600px;
}

.detail-table {
  width: 98%;
  min-width: 580px;
  max-width: 580px;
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

.detail-table th:nth-child(1),
.detail-table td:nth-child(1) { width: 30px; }
.detail-table th:nth-child(2),
.detail-table td:nth-child(2) { width: 140px; }
.detail-table th:nth-child(3),
.detail-table td:nth-child(3) { width: 60px; }
.detail-table th:nth-child(4),
.detail-table td:nth-child(4) { width: 50px; }
.detail-table th:nth-child(5),
.detail-table td:nth-child(5) { width: 40px; }
.detail-table th:nth-child(6),
.detail-table td:nth-child(6) { width: 220px; text-align: left; }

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
  background-color: #e0eaff;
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
  width: 160px;
  min-width: 160px;
  max-width: 180px;
  word-break: break-all;
}

.approval-table th:nth-child(4),
.approval-table td:nth-child(4) {
  width: 100px;
  min-width: 100px;
  max-width: 120px;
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
  width: 100px;
  min-width: 100px;
  max-width: 120px;
  word-break: break-all;
}

.approval-table th:nth-child(7),
.approval-table td:nth-child(7) {
  width: 430px;
  min-width: 430px;
  max-width: 450px;
  word-break: break-all;
}
.approval-table td:nth-child(7) {
  overflow-x: auto;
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

/* 明確設定每個欄位的寬度 */
.approvers-table th:nth-child(1),
.approvers-table td:nth-child(1) { 
  width: 33.33% !important; /* 使用同等比例 */
  min-width: 120px;
}

.approvers-table th:nth-child(2),
.approvers-table td:nth-child(2) { 
  width: 33.33% !important;
  min-width: 120px;
}

.approvers-table th:nth-child(3),
.approvers-table td:nth-child(3) { 
  width: 33.33% !important;
  min-width: 120px;
}
    
/* 確保父容器不會限制寬度 */
.approval-table td:nth-child(7) {
  padding: 10px;
  min-width: 430px;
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
