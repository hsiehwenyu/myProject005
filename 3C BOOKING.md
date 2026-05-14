根據您提供的「家庭 3C 資源借用管理系統」軟體設計說明書（SDD），我已將其轉換為適合開發使用的 Markdown 格式。這份文件結構化地整理了架構、資料模型、API 規範及 UI 設計，您可以直接將此作為開發腳本或專案規格。

# ---

**專案開發規格書：家庭 3C 資源借用管理系統 (V1.0)**

## **1\. 系統概述與架構**

本系統旨在管理家庭內共用電子設備（如平板、筆電等）的預約流程 。

1.1 技術堆疊建議

* **前端**：React 18 / Vue 3 \+ Tailwind CSS（需實作甘特圖視覺化介面）  
* **後端**：Node.js (Express) 或 Python FastAPI  
* **資料庫**：PostgreSQL 或 SQLite  
* **認證**：JWT (Access Token 1h / Refresh Token 7d)

1.2 系統角色

* **管理者 (ADMIN)**：負責資源維護、審核申請 。

* **一般使用者 (MEMBER)**：查詢資源、提交與取消自身預約 。

## ---

**2\. 資料模型設計 (Data Model)**

系統核心包含三張主要資料表 ：

2.1 資源表 (Resources)

| 欄位 | 型態 | 說明 |
| :---- | :---- | :---- |
| resource\_id | UUID (PK) | 資源唯一代碼 |
| resource\_name | VARCHAR | 設備名稱（如：Switch） |
| resource\_type | VARCHAR | 類型（筆電/平板/電視/遊戲機） |
| max\_hours\_per\_day | INT | 每日最長借用時數限制 |
| available\_from | TIME | 可借用開始時間 (預設 06:00) |
| available\_to | TIME | 可借用結束時間 (預設 22:00) |
| is\_active | BOOLEAN | 是否啟用 |

2.2 預約表 (Bookings)

| 欄位 | 型態 | 說明 |
| :---- | :---- | :---- |
| booking\_id | UUID (PK) | 預約唯一代碼 |
| resource\_id | UUID (FK) | 關聯資源 |
| applicant\_id | UUID (FK) | 申請人 ID |
| booking\_date | DATE | 預約日期 |
| start\_time | TIME | 開始時間 |
| end\_time | TIME | 結束時間 |
| status | ENUM | PENDING / APPROVED / REJECTED / CANCELLED |

---

3\. 核心業務邏輯與 API 規範

3.1 狀態流轉 (State Machine)

1. **提交**：使用者提交預約 → 狀態變更為 PENDING 。

2. **審核**：管理者核准 (APPROVED) 或 拒絕 (REJECTED) 。

3. **取消**：申請人可在 PENDING 狀態下自行 CANCELLED 。

4. **完成**：系統於結束時間後自動轉為 COMPLETED 。

3.2 關鍵 API

* GET /api/bookings/timeline：取得甘特圖所需的時間軸資料 。

* POST /api/bookings：提交申請（需進行時段衝突與每日時數檢核） 。

* PUT /api/bookings/:id/approve：管理者核准預約 。

---

4\. 介面與功能需求

4.1 甘特時間軸預約 (Gantt-style UI)

* **左欄**：顯示資源名稱 。

* **右欄**：每格 30 分鐘的時間軸（AM6 \~ PM6） 。

* **視覺化**：  
  * **紅色**：已核准預約 。

  * **橘色**：待審核預約（僅管理者與申請人可見） 。

  * **淺藍**：可選取範圍 。

4.2 通知機制

* 預約提交時：發送 LINE/Email 給管理者 。

* 審核完成時：發送結果給申請人 。

---

5\. 開發驗收標準 (UAT)

* \[ \] **衝突檢查**：同一時段同一資源不可重複預約 。

* \[ \] **權限控制**：非管理者無法存取審核 API 。

* \[ \] **響應效能**：時間軸查詢回應需 \< 2 秒 。

* \[ \] **跨平台**：支援手機與桌機瀏覽器存取 。  
