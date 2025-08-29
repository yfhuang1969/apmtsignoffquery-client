<template>
  <div class="form-query" :class="{ 'dark-mode': isDarkMode }">
    <h3>表單追蹤查詢</h3>
    <div class="query-form query-form-col">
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
        </div>
        <span class="error" v-if="error">{{error}}</span>
      </div>
    </div>

    <!-- 查詢中動畫 -->
    <div v-if="loading" class="loading-spinner">
      查詢中...
    </div>

    <!-- 第二個框：查詢結果 -->
    <div v-if="masterList.length > 0" class="result-section">
      <h3>表單查詢結果</h3>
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
    const error = ref('');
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
      formNumber.value = formNumber.value.toUpperCase();
    };

    // 查詢申請者主檔與明細
    const queryApplicant = async () => {
      error.value = '';
      masterList.value = [];
      signStatus.value = []; // ← 修正這裡

      // 日期必填且差距不可超過31天
      if (!startDate.value || !endDate.value) {
        error.value = '請選擇起始日期與結束日期';
        return;
      }

      const start = new Date(startDate.value);
      const end = new Date(endDate.value);
      const diff = (end - start) / (1000 * 60 * 60 * 24);
      if (diff < 0) {
        error.value = '結束日期不可早於起始日期';
        return;
      }
      if (diff > 31) {
        error.value = '日期區間不可超過31天';
        return;
      }
      // 其他條件檢查
      if (!formType.value) {
        error.value = '請選擇表單類型';
        return;
      }
      if (!formNumber.value && !applicantName.value && !supplyerName.value && !goods.value) {
        error.value = '請至少輸入單號、申請者姓名、供應商、商品其中一項';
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
          error.value = res.data.message;
        }
      } catch (e) {
        error.value = '查詢失敗';
      } finally {
        loading.value = false;
      }
    };

    // 查詢單號簽核狀態
    const querySignStatus = async (docNo) => {
      loading.value = true;
      signStatus.value = [];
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
          error.value = res.data.message;
        }
      } catch (err) {
        error.value = "查詢失敗: " + (err.response?.data?.message || err.message);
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
      error,
      loading,
      masterList,
      signStatus,
      queryApplicant,
      querySignStatus
    };
  }
};
</script>

<style scoped>
.form-query {
  margin-top: 30px;
}

.query-form-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  width: 600px;
  margin: 20px auto 20px auto; /* 修正這一行 */
  padding-top: 10px;
}

.form-row {
  display: flex;
  flex-direction: row;
  width: 100%;
  gap: 10px;
  justify-content: flex-start;
}

/* 只針對查詢button那一排置中 */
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
  margin-right: 8px;
  font-size: 1rem;
}

.form-input,
.query-input {
  width: 176px;
  min-width: 140px;
  max-width: 200px;
  height: 32px;
  font-size: 1rem;
  text-align: left;
  box-sizing: border-box;
}

.btn-group {
  display: flex;
  justify-content: center;
  width: 100%;
}

.form-btn {
  min-width: 80px;
  height: 32px;
  font-size: 1rem;
  margin-left: 30;
  text-align: center;
}

.error {
  color: #ff4444;
  margin-left: 0px;
  font-size: 1rem;
  text-align: left;
}

.loading-spinner {
  margin: 16px 0;
  font-size: 1.1rem;
  color: #2d8cf0;
  text-align: center;
  letter-spacing: 2px;
}

.result-section {
  margin-top: 20px;
}

.result-table {
  width: 100%;
  min-width: 100%;
  max-width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

.result-table th,
.result-table td {
  border: 1px solid #ccc;
  padding: 6px 8px;
  text-align: center;
  font-size: 1rem;
}

.result-table th:nth-child(1),
.result-table td:nth-child(1) {
  width: 160px;
  min-width: 160px;
  max-width: 160px;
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
  width: 80px;
  min-width: 80px;
  max-width: 80px;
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
  width: 100%;
  min-width: 500px;
  max-width: 500px;
  border-collapse: collapse;
  margin: 0 auto;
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
.detail-table td:nth-child(2) { width: 120px; }
.detail-table th:nth-child(3),
.detail-table td:nth-child(3) { width: 60px; }
.detail-table th:nth-child(4),
.detail-table td:nth-child(4) { width: 60px; }
.detail-table th:nth-child(5),
.detail-table td:nth-child(5) { width: 40px; }
.detail-table th:nth-child(6),
.detail-table td:nth-child(6) { width: 200px; text-align: left; }

/* 基礎樣式 */
.result-section {
  background: #f9f9f9;
  padding: 20px;
  border-radius: 5px;
  transition: background-color 0.3s;
}

.result-table {
  width: 100%;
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

/* 奇數行底色 */
.result-table tbody tr:nth-child(odd) {
  background-color: #fdfdfd;
}

/* 滑鼠懸停效果 */
.result-table tbody tr:hover {
  background-color: #f0f0f0;
}

/* 深色模式樣式 */
.form-query.dark-mode {
  color: #e0e0e0;
  background-color: #121212;
}

.dark-mode .query-form,
.dark-mode .result-section {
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

/* 查詢中動畫樣式 */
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
  font-size: 1.2rem;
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

.approval-section {
  margin-top: 20px;
  background: #f9f9f9;
  padding: 20px;
  border-radius: 5px;
  transition: background-color 0.3s;
}
.dark-mode .approval-section {
  background-color: #1e1e1e;
}

.approval-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

.approval-table th,
.approval-table td {
  border: 1px solid #ccc;
  padding: 6px 8px;
  text-align: center;
  font-size: 1rem;
}

.approval-table th {
  background-color: #e0eaff;
  position: sticky;
  top: 0;
}

.approval-table tbody tr:nth-child(odd) {
  background-color: #f7faff;
}

.approval-table tbody tr:hover {
  background-color: #e6f0ff;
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

/* approvers-table 寬度放大 */
.approvers-table {
  width: 320px;
  min-width: 320px;
  max-width: 400px;
  border-collapse: collapse;
  margin: 0 auto;
  table-layout: fixed;
}

.approvers-table th,
.approvers-table td {
  border: 1px solid #ccc;
  padding: 4px 6px;
  text-align: center;
  font-size: 0.95rem;
  word-break: break-all;
}

/* approval-table 第三欄(單號)及第五欄(提交時間)寬度縮小 */
.approval-table th:nth-child(3),
.approval-table td:nth-child(3) {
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
</style>
