# 営業日報システム API仕様書

## 共通仕様

### ベースURL

```
/api/v1
```

### 認証

- Bearer Token（JWT）をAuthorizationヘッダに付与
- ログインAPI以外は全て認証必須

```
Authorization: Bearer <token>
```

### 共通レスポンス形式

#### 成功時

```json
{
  "status": "success",
  "data": { ... }
}
```

#### エラー時

```json
{
  "status": "error",
  "message": "エラーメッセージ",
  "errors": [{ "field": "email", "message": "メールアドレスの形式が不正です" }]
}
```

### 共通HTTPステータスコード

| コード | 意味                 |
| ------ | -------------------- |
| 200    | 成功                 |
| 201    | 作成成功             |
| 400    | リクエスト不正       |
| 401    | 認証エラー           |
| 403    | 権限不足             |
| 404    | リソース未存在       |
| 422    | バリデーションエラー |
| 500    | サーバーエラー       |

### ページネーション

一覧系APIは以下のクエリパラメータで制御する。

| パラメータ | 型      | デフォルト | 説明                           |
| ---------- | ------- | ---------- | ------------------------------ |
| page       | integer | 1          | ページ番号                     |
| per_page   | integer | 20         | 1ページあたりの件数（最大100） |

レスポンスに以下のメタ情報を含む。

```json
{
  "status": "success",
  "data": [ ... ],
  "meta": {
    "current_page": 1,
    "per_page": 20,
    "total_count": 58,
    "total_pages": 3
  }
}
```

---

## API一覧

| No  | メソッド | エンドポイント              | 概要               | 権限             |
| --- | -------- | --------------------------- | ------------------ | ---------------- |
| 1   | POST     | /auth/login                 | ログイン           | 全員             |
| 2   | POST     | /auth/logout                | ログアウト         | 全員             |
| 3   | GET      | /daily-reports              | 日報一覧取得       | 全員             |
| 4   | POST     | /daily-reports              | 日報作成           | 営業             |
| 5   | GET      | /daily-reports/:id          | 日報詳細取得       | 全員             |
| 6   | PUT      | /daily-reports/:id          | 日報更新           | 営業（本人のみ） |
| 7   | DELETE   | /daily-reports/:id          | 日報削除           | 営業（本人のみ） |
| 8   | POST     | /daily-reports/:id/comments | コメント追加       | 上長             |
| 9   | GET      | /customers                  | 顧客一覧取得       | 全員             |
| 10  | POST     | /customers                  | 顧客登録           | 管理者           |
| 11  | GET      | /customers/:id              | 顧客詳細取得       | 全員             |
| 12  | PUT      | /customers/:id              | 顧客更新           | 管理者           |
| 13  | GET      | /sales-persons              | 営業担当者一覧取得 | 管理者           |
| 14  | POST     | /sales-persons              | 営業担当者登録     | 管理者           |
| 15  | GET      | /sales-persons/:id          | 営業担当者詳細取得 | 管理者           |
| 16  | PUT      | /sales-persons/:id          | 営業担当者更新     | 管理者           |

---

## 1. 認証API

### POST /auth/login

ログイン認証を行い、JWTトークンを返却する。

**リクエスト**

```json
{
  "email": "yamada@example.com",
  "password": "password123"
}
```

| フィールド | 型     | 必須 | 説明           |
| ---------- | ------ | ---- | -------------- |
| email      | string | ○    | メールアドレス |
| password   | string | ○    | パスワード     |

**レスポンス（200）**

```json
{
  "status": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "name": "山田太郎",
      "email": "yamada@example.com",
      "is_manager": false
    }
  }
}
```

**エラー（401）**

```json
{
  "status": "error",
  "message": "メールアドレスまたはパスワードが正しくありません"
}
```

---

### POST /auth/logout

ログアウト処理を行う。

**レスポンス（200）**

```json
{
  "status": "success",
  "message": "ログアウトしました"
}
```

---

## 2. 日報API

### GET /daily-reports

日報一覧を取得する。営業担当者は自分の日報のみ、上長は部下の日報も取得可能。

**クエリパラメータ**

| パラメータ      | 型                  | 必須 | 説明                           |
| --------------- | ------------------- | ---- | ------------------------------ |
| page            | integer             | -    | ページ番号                     |
| per_page        | integer             | -    | 1ページあたりの件数            |
| date_from       | string (YYYY-MM-DD) | -    | 報告日の開始日                 |
| date_to         | string (YYYY-MM-DD) | -    | 報告日の終了日                 |
| sales_person_id | integer             | -    | 営業担当者ID（上長のみ指定可） |

**レスポンス（200）**

```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "report_date": "2026-03-04",
      "sales_person": {
        "id": 1,
        "name": "山田太郎"
      },
      "visit_count": 3,
      "has_comments": true,
      "created_at": "2026-03-04T17:30:00+09:00"
    }
  ],
  "meta": {
    "current_page": 1,
    "per_page": 20,
    "total_count": 58,
    "total_pages": 3
  }
}
```

---

### POST /daily-reports

日報を新規作成する。訪問記録を含めて一括登録する。

**リクエスト**

```json
{
  "report_date": "2026-03-04",
  "visits": [
    {
      "customer_id": 1,
      "visited_at": "2026-03-04T09:00:00+09:00",
      "content": "新規提案の打合せ。先方の課題をヒアリングし、次回見積もり提出予定。"
    },
    {
      "customer_id": 3,
      "visited_at": "2026-03-04T11:00:00+09:00",
      "content": "見積もり提出。概ね好感触、来週回答予定。"
    }
  ],
  "problem": "競合他社の値下げへの対応方針について相談したい。",
  "plan": "ABC商事へ見積もり再提出、GHI物産へ初回訪問。"
}
```

| フィールド           | 型                  | 必須 | 説明                      |
| -------------------- | ------------------- | ---- | ------------------------- |
| report_date          | string (YYYY-MM-DD) | ○    | 報告日                    |
| visits               | array               | ○    | 訪問記録リスト（1件以上） |
| visits[].customer_id | integer             | ○    | 顧客ID                    |
| visits[].visited_at  | string (ISO 8601)   | ○    | 訪問日時                  |
| visits[].content     | string              | ○    | 訪問内容                  |
| problem              | string              | -    | 課題・相談                |
| plan                 | string              | -    | 明日やること              |

**レスポンス（201）**

```json
{
  "status": "success",
  "data": {
    "id": 10,
    "report_date": "2026-03-04",
    "sales_person": {
      "id": 1,
      "name": "山田太郎"
    },
    "visits": [
      {
        "id": 20,
        "customer": {
          "id": 1,
          "name": "ABC商事"
        },
        "visited_at": "2026-03-04T09:00:00+09:00",
        "content": "新規提案の打合せ。先方の課題をヒアリングし、次回見積もり提出予定。"
      },
      {
        "id": 21,
        "customer": {
          "id": 3,
          "name": "DEF工業"
        },
        "visited_at": "2026-03-04T11:00:00+09:00",
        "content": "見積もり提出。概ね好感触、来週回答予定。"
      }
    ],
    "problem": "競合他社の値下げへの対応方針について相談したい。",
    "plan": "ABC商事へ見積もり再提出、GHI物産へ初回訪問。",
    "comments": [],
    "created_at": "2026-03-04T17:30:00+09:00",
    "updated_at": "2026-03-04T17:30:00+09:00"
  }
}
```

**エラー（422）**

```json
{
  "status": "error",
  "message": "バリデーションエラー",
  "errors": [
    { "field": "report_date", "message": "この日付の日報は既に存在します" },
    { "field": "visits[0].customer_id", "message": "存在しない顧客IDです" }
  ]
}
```

---

### GET /daily-reports/:id

日報の詳細を取得する。訪問記録・コメントを含む。

**レスポンス（200）**

```json
{
  "status": "success",
  "data": {
    "id": 10,
    "report_date": "2026-03-04",
    "sales_person": {
      "id": 1,
      "name": "山田太郎"
    },
    "visits": [
      {
        "id": 20,
        "customer": {
          "id": 1,
          "name": "ABC商事"
        },
        "visited_at": "2026-03-04T09:00:00+09:00",
        "content": "新規提案の打合せ。先方の課題をヒアリングし、次回見積もり提出予定。"
      }
    ],
    "problem": "競合他社の値下げへの対応方針について相談したい。",
    "plan": "ABC商事へ見積もり再提出、GHI物産へ初回訪問。",
    "comments": [
      {
        "id": 5,
        "commenter": {
          "id": 2,
          "name": "佐藤部長"
        },
        "body": "競合の件、明日の会議で対応策を検討しましょう。",
        "created_at": "2026-03-04T18:30:00+09:00"
      }
    ],
    "created_at": "2026-03-04T17:30:00+09:00",
    "updated_at": "2026-03-04T17:30:00+09:00"
  }
}
```

---

### PUT /daily-reports/:id

日報を更新する。本人のみ更新可能。訪問記録は洗い替え（全件削除して再登録）する。

**リクエスト**

```json
{
  "report_date": "2026-03-04",
  "visits": [
    {
      "customer_id": 1,
      "visited_at": "2026-03-04T09:00:00+09:00",
      "content": "新規提案の打合せ（内容更新）"
    }
  ],
  "problem": "課題内容を更新",
  "plan": "明日の予定を更新"
}
```

**レスポンス（200）**

日報詳細と同一の形式で返却する。

---

### DELETE /daily-reports/:id

日報を削除する。本人のみ削除可能。関連する訪問記録・コメントも削除する。

**レスポンス（200）**

```json
{
  "status": "success",
  "message": "日報を削除しました"
}
```

---

### POST /daily-reports/:id/comments

日報にコメントを追加する。上長のみ実行可能。

**リクエスト**

```json
{
  "body": "競合の件、明日の会議で対応策を検討しましょう。"
}
```

| フィールド | 型     | 必須 | 説明         |
| ---------- | ------ | ---- | ------------ |
| body       | string | ○    | コメント内容 |

**レスポンス（201）**

```json
{
  "status": "success",
  "data": {
    "id": 5,
    "commenter": {
      "id": 2,
      "name": "佐藤部長"
    },
    "body": "競合の件、明日の会議で対応策を検討しましょう。",
    "created_at": "2026-03-04T18:30:00+09:00"
  }
}
```

---

## 3. 顧客API

### GET /customers

顧客一覧を取得する。

**クエリパラメータ**

| パラメータ | 型      | 必須 | 説明                           |
| ---------- | ------- | ---- | ------------------------------ |
| page       | integer | -    | ページ番号                     |
| per_page   | integer | -    | 1ページあたりの件数            |
| name       | string  | -    | 顧客名（部分一致検索）         |
| phone      | string  | -    | 電話番号（部分一致検索）       |
| is_active  | boolean | -    | 有効フラグ（デフォルト: true） |

**レスポンス（200）**

```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "name": "ABC商事",
      "address": "東京都千代田区丸の内1-1-1",
      "phone": "03-1234-5678",
      "is_active": true,
      "created_at": "2026-01-15T10:00:00+09:00",
      "updated_at": "2026-01-15T10:00:00+09:00"
    }
  ],
  "meta": {
    "current_page": 1,
    "per_page": 20,
    "total_count": 45,
    "total_pages": 3
  }
}
```

---

### POST /customers

顧客を新規登録する。管理者のみ実行可能。

**リクエスト**

```json
{
  "name": "GHI物産",
  "address": "名古屋市中区栄3-1-1",
  "phone": "052-123-4567"
}
```

| フィールド | 型     | 必須 | 説明     |
| ---------- | ------ | ---- | -------- |
| name       | string | ○    | 顧客名   |
| address    | string | -    | 住所     |
| phone      | string | -    | 電話番号 |

**レスポンス（201）**

```json
{
  "status": "success",
  "data": {
    "id": 10,
    "name": "GHI物産",
    "address": "名古屋市中区栄3-1-1",
    "phone": "052-123-4567",
    "is_active": true,
    "created_at": "2026-03-04T10:00:00+09:00",
    "updated_at": "2026-03-04T10:00:00+09:00"
  }
}
```

---

### GET /customers/:id

顧客の詳細を取得する。

**レスポンス（200）**

POST /customers のレスポンスと同一形式。

---

### PUT /customers/:id

顧客情報を更新する。管理者のみ実行可能。

**リクエスト**

```json
{
  "name": "GHI物産株式会社",
  "address": "名古屋市中区栄3-1-1",
  "phone": "052-123-4567",
  "is_active": true
}
```

| フィールド | 型      | 必須 | 説明       |
| ---------- | ------- | ---- | ---------- |
| name       | string  | -    | 顧客名     |
| address    | string  | -    | 住所       |
| phone      | string  | -    | 電話番号   |
| is_active  | boolean | -    | 有効フラグ |

**レスポンス（200）**

POST /customers のレスポンスと同一形式。

---

## 4. 営業担当者API

### GET /sales-persons

営業担当者一覧を取得する。管理者のみ実行可能。

**クエリパラメータ**

| パラメータ | 型      | 必須 | 説明                           |
| ---------- | ------- | ---- | ------------------------------ |
| page       | integer | -    | ページ番号                     |
| per_page   | integer | -    | 1ページあたりの件数            |
| name       | string  | -    | 氏名（部分一致検索）           |
| is_active  | boolean | -    | 有効フラグ（デフォルト: true） |

**レスポンス（200）**

```json
{
  "status": "success",
  "data": [
    {
      "id": 1,
      "name": "山田太郎",
      "email": "yamada@example.com",
      "manager": {
        "id": 2,
        "name": "佐藤部長"
      },
      "is_active": true,
      "created_at": "2026-01-10T09:00:00+09:00",
      "updated_at": "2026-01-10T09:00:00+09:00"
    }
  ],
  "meta": {
    "current_page": 1,
    "per_page": 20,
    "total_count": 12,
    "total_pages": 1
  }
}
```

---

### POST /sales-persons

営業担当者を新規登録する。管理者のみ実行可能。

**リクエスト**

```json
{
  "name": "田中次郎",
  "email": "tanaka@example.com",
  "password": "securePass123",
  "manager_id": 2
}
```

| フィールド | 型      | 必須 | 説明                    |
| ---------- | ------- | ---- | ----------------------- |
| name       | string  | ○    | 氏名                    |
| email      | string  | ○    | メールアドレス（一意）  |
| password   | string  | ○    | パスワード（8文字以上） |
| manager_id | integer | -    | 上長の営業担当者ID      |

**レスポンス（201）**

```json
{
  "status": "success",
  "data": {
    "id": 5,
    "name": "田中次郎",
    "email": "tanaka@example.com",
    "manager": {
      "id": 2,
      "name": "佐藤部長"
    },
    "is_active": true,
    "created_at": "2026-03-04T10:00:00+09:00",
    "updated_at": "2026-03-04T10:00:00+09:00"
  }
}
```

---

### GET /sales-persons/:id

営業担当者の詳細を取得する。管理者のみ実行可能。

**レスポンス（200）**

POST /sales-persons のレスポンスと同一形式。

---

### PUT /sales-persons/:id

営業担当者情報を更新する。管理者のみ実行可能。

**リクエスト**

```json
{
  "name": "田中次郎",
  "email": "tanaka@example.com",
  "password": "newPassword456",
  "manager_id": 2,
  "is_active": true
}
```

| フィールド | 型      | 必須 | 説明                         |
| ---------- | ------- | ---- | ---------------------------- |
| name       | string  | -    | 氏名                         |
| email      | string  | -    | メールアドレス（一意）       |
| password   | string  | -    | パスワード（変更時のみ指定） |
| manager_id | integer | -    | 上長の営業担当者ID           |
| is_active  | boolean | -    | 有効フラグ                   |

**レスポンス（200）**

POST /sales-persons のレスポンスと同一形式。
