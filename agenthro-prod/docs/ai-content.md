# ให้ AI เขียน/แก้เนื้อหา AGENTHRO โดยไม่ต้องเข้า EmDash Admin

คู่มือนี้สำหรับเพื่อนที่อยากให้ AI ช่วยเพิ่มหรือแก้เนื้อหาในเว็บ โดยไม่ต้องเข้า admin UI เอง
ทำได้ 2 วิธี:

1. **ใช้ AI coding agent ในโปรเจกต์ + EmDash CLI** (แนะนำถ้าใช้ Claude Code, Cursor, OpenCode ฯลฯ)
2. **ต่อ AI เข้ากับ MCP server ของเว็บ** (เหมาะกับ client ที่รองรับ MCP เช่น Claude Desktop)

ทั้งสองวิธีแก้ข้อมูลชุดเดียวกับ admin — สิ่งที่ AI สร้าง/แก้จะขึ้นเว็บจริงหลัง publish

- เว็บ: <https://agenthro.creativelabth.com>
- Admin: <https://agenthro.creativelabth.com/_emdash/admin>
- API token: Admin → Settings → API Tokens (`/_emdash/admin/settings/api-tokens`)

> **คำเตือน:** API token และรหัส login มีสิทธิ์เขียนเว็บจริง ห้าม commit ลง repo และห้ามส่งในแชทสาธารณะ

---

## สรุปสิ่งที่ AI ทำได้

| งาน | Collection | หมายเหตุ |
| --- | --- | --- |
| เพิ่ม/แก้ Publication ในหน้า 4A | `publications` | ต้องเลือก `research_theme` ให้ตรงหน้า |
| เพิ่ม/แก้ People | `people` | role ต้องอยู่ในกลุ่มที่หน้าเว็บแสดง |
| เพิ่ม/แก้ Project (หน้า Works) | `projects` | ใช้บนหน้าแรก |
| แก้การ์ด 4A | `research_themes` | เพิ่ม theme ใหม่ต้องให้นักพัฒนาทำ |
| เขียนบทความ/หน้าเว็บ | `posts`, `pages` | content เป็น Portable Text |

หน้า 4A:
`/Attribution`, `/Attachment`, `/Authority`, `/Adaptation`

Publication จะไปอยู่หน้าไหน ดูจาก field **`research_theme`**:

- `Attribution` → `/Attribution`
- `Attachment` → `/Attachment`
- `Authority` → `/Authority`
- `Adaptation` → `/Adaptation`

---

## วิธีที่ 1: AI coding agent + EmDash CLI (แนะนำ)

AI agent ที่รันในโปรเจกต์ (Claude Code, Cursor, OpenCode ฯลฯ) สามารถเรียกคำสั่ง `npx emdash` ได้
ข้อดีคือ AI เห็น schema, อัปโหลดไฟล์, และ debug error ได้จาก terminal โดยตรง

### 1. เตรียมเครื่อง

```bash
git clone https://github.com/Poohmuhahaha/agenthro.git
cd agenthro/agenthro-prod
npm install
```

### 2. Login ครั้งเดียว

```bash
npx emdash login --url https://agenthro.creativelabth.com
```

ถ้าใช้ dev server ในเครื่อง:

```bash
npm run dev
# อีก terminal
npx emdash login --url http://localhost:4321
```

### 3. ตรวจ schema ก่อนเขียน

AI ควรเช็ก schema ทุกครั้งก่อนสร้าง/แก้:

```bash
npx emdash schema get publications --url https://agenthro.creativelabth.com
npx emdash schema get people --url https://agenthro.creativelabth.com
```

### 4. เพิ่ม Publication (งาน/ผลงาน) พร้อมลิงก์

ตัวอย่างงานแบบ Physical/Digital:

```bash
npx emdash content create publications \
  --slug my-new-work \
  --data '{
    "title": "MY NEW WORK",
    "research_theme": "Attribution",
    "format": "Physical",
    "publication_type": "Other",
    "summary": "คำอธิบายสั้น ๆ",
    "external_url": "https://example.com",
    "links": [
      { "label": "GitHub", "url": "https://github.com/example/repo" },
      { "label": "YouTube", "url": "https://youtube.com/..." }
    ],
    "sort": 20
  }' \
  --url https://agenthro.creativelabth.com
```

CLI จะ **auto-publish** ให้ทันที
ถ้าอยากเก็บเป็น draft ใช้ `--draft`

ตัวอย่าง Publication แบบบทความ/paper (ไม่ต้องมี `format`):

```bash
npx emdash content create publications \
  --slug my-paper \
  --data '{
    "title": "My Paper",
    "research_theme": "Authority",
    "authors": "ชื่อผู้เขียน",
    "publication_type": "Academic Paper",
    "venue": "ชื่อวารสาร/งานประชุม",
    "year": 2026,
    "pdf_file": { "id": "MEDIA_ID" },
    "sort": 21
  }' \
  --url https://agenthro.creativelabth.com
```

### 5. อัปโหลด PDF / รูปภาพ

```bash
npx emdash media upload ./paper.pdf \
  --url https://agenthro.creativelabth.com \
  --json
```

ผลลัพธ์จะมี `id` ของ media ให้นำไปใส่ใน field `pdf_file` หรือ `cover`:

```json
"pdf_file": { "id": "01MEDIA..." }
```

> `pdf_file` รับเฉพาะ `application/pdf` เท่านั้น

### 6. แก้เนื้อหาเดิม (ต้องอ่านก่อนเขียน)

CLI บังคับ read-before-write:

```bash
# 1) อ่านของเดิม + เอา _rev
npx emdash content get publications 01CONTENT... \
  --url https://agenthro.creativelabth.com --json

# 2) แก้ด้วย _rev ที่ได้
npx emdash content update publications 01CONTENT... \
  --rev "REV_FROM_GET" \
  --data '{ "title": "ชื่อใหม่" }' \
  --url https://agenthro.creativelabth.com
```

ถ้าเจอ `409 CONFLICT` ให้อ่านใหม่แล้วแก้ด้วย `_rev` ใหม่

### 7. Publish / Unpublish / ตรวจสอบ

```bash
npx emdash content list publications --status published --url https://agenthro.creativelabth.com
npx emdash content publish publications 01CONTENT... --url https://agenthro.creativelabth.com
npx emdash content unpublish publications 01CONTENT... --url https://agenthro.creativelabth.com
```

### 8. Prompt ตัวอย่างที่ส่งให้ AI

คัดลอกไปวางใน Claude Code / Cursor / OpenCode:

```text
คุณเป็นผู้ช่วยจัดการเนื้อหาเว็บ AGENTHRO ผ่าน EmDash CLI

เป้าหมาย: เพิ่ม Publication ใหม่ 1 รายการ
ข้อมูล:
- title: ...
- research_theme: Attribution | Attachment | Authority | Adaptation
- format: Physical | Digital
- summary: ...
- external_url: ...
- links: ...
- (ถ้ามีไฟล์) ไฟล์ PDF: ...

กติกา:
1. ตรวจ schema ก่อนด้วย `npx emdash schema get publications --url https://agenthro.creativelabth.com`
2. ใช้ collection `publications`
3. `research_theme` ต้องเป็นหนึ่งใน 4 ค่าเท่านั้น
4. ถ้ามี PDF ให้ upload ก่อนด้วย `npx emdash media upload <file> --url ... --json`
   แล้วใช้ `{ "id": "..." }` ใน `pdf_file`
5. สร้างด้วย `npx emdash content create publications --slug <unique-slug> --data '<json>' --url ...`
6. ห้ามลบหรือแก้ content อื่นโดยไม่ได้รับอนุญาต
7. สรุปผลลัพธ์: id, slug, status, หน้าเว็บที่จะไปแสดง
```

ตัวอย่าง prompt สำหรับเพิ่ม People:

```text
เพิ่มคนใน collection `people` ผ่าน EmDash CLI:
- name: JANE DOE
- role: RESEARCH AFFILIATE   (ต้องเป็น role ที่หน้าเว็บรองรับ)
- description: ...
- footer: AGENTHRO / RESEARCH AFFILIATE
- initials: JD
- eyebrow: PEOPLE / AGENTHRO
- sort: 13

ตรวจ schema ก่อน, สร้างด้วย `npx emdash content create people ...`,
แล้วสรุปผลให้ฉัน
```

Role ที่หน้า People รองรับ:

| Role ใน CMS | กลุ่มที่แสดง |
| --- | --- |
| `DIRECTOR`, `ADVISOR`, `MANAGER`, `MANAGEMENT`, `LEAD` | Manager |
| `RESEARCHER`, `SCHOLARSHIP RESEARCHER`, `RESEARCH SCIENTIST` | Scholarship Researchers |
| `RESEARCH AFFILIATE`, `AFFILIATE` | Research Affiliate |

ถ้าใส่ role อื่น คนนั้นจะไม่ถูกจัดเข้ากลุ่มใดและไม่แสดงในหน้า People

---

## วิธีที่ 2: MCP (สำหรับ AI client ที่รองรับ)

เว็บมี MCP server (Streamable HTTP) ที่:

```text
https://agenthro.creativelabth.com/_emdash/api/mcp
```

MCP endpoint นี้ **รับเฉพาะ Bearer token** (API token) — session cookie ของ admin ใช้ไม่ได้

### 1. สร้าง API token

1. เข้า Admin → Settings → API Tokens
   (`https://agenthro.creativelabth.com/_emdash/admin/settings/api-tokens`)
2. สร้าง token ใหม่ เลือก scope:
   - **Content Read**
   - **Content Write**
   - **Media Read**
   - **Media Write**
   - **Schema Read**
   - (ถ้าต้องจัดการ taxonomy เพิ่ม **Taxonomies Manage**)
3. คัดลอก token เก็บไว้ (แสดงครั้งเดียว)

### 2. ตั้งค่า MCP client

ตัวอย่าง config (Claude Desktop / client ที่ใช้ `mcpServers`):

```json
{
  "mcpServers": {
    "agenthro-cms": {
      "type": "http",
      "url": "https://agenthro.creativelabth.com/_emdash/api/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_API_TOKEN"
      }
    }
  }
}
```

ถ้า client รองรับ environment variable ให้เก็บ token ใน env เช่น:

```json
"headers": {
  "Authorization": "Bearer ${AGENTHRO_API_TOKEN}"
}
```

แล้ว `export AGENTHRO_API_TOKEN="..."` ก่อนเปิด client

> Client แต่ละตัวใช้รูปแบบ config ต่างกัน — ดู docs ของ client นั้นประกอบ
> บาง client (เช่น Claude Desktop บางเวอร์ชัน) อาจต้องใช้ bridge เช่น `npx mcp-remote <url>` หรือ connector ของ client เอง
> บาง client รองรับ OAuth discovery ของ MCP endpoint นี้ด้วย แต่การใช้ API token ตรง ๆ จะง่ายกว่า

### ทดสอบ MCP ด้วย curl

หลังสร้าง API token แล้ว ทดสอบว่า endpoint ทำงาน:

```bash
curl -s -X POST https://agenthro.creativelabth.com/_emdash/api/mcp \
  -H "Authorization: Bearer $AGENTHRO_API_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

ถ้าสำเร็จจะได้ response แบบ SSE (`event: message` + `data: ...`) ซึ่งมี tools เช่น
`content_list`, `content_get`, `content_create`, `content_update`, `content_publish`, `media_upload`

> ถ้าไม่ใส่ header `Accept: application/json, text/event-stream` อาจได้ `406 Not Acceptable`
> (MCP client ปกติจะใส่ header นี้ให้เอง)

### 3. Tools ที่ใช้บ่อย

- `schema_get_collection` — ดู field/ตัวเลือกที่ถูกต้อง
- `content_list`, `content_get` — ดูของเดิม + เอา `_rev`
- `content_create` — สร้าง (ค่าเริ่มต้นเป็น draft)
- `content_update` — แก้ (ต้องส่ง `_rev` จาก `content_get`)
- `content_publish` — publish
- `content_unpublish` — unpublish
- `media_upload` — อัปโหลดไฟล์แบบ base64
- `media_list` — ดู media ที่มี
- `taxonomy_list`, `taxonomy_list_terms` — ดู taxonomy/term (ถ้าใช้)

### 4. Prompt ตัวอย่างสำหรับ MCP

```text
You are managing the AGENTHRO EmDash site via MCP.

Task: add one publication to the `publications` collection.

1. First call `schema_get_collection` for `publications` and read the field definitions.
2. Then call `content_create` with:
   - collection: "publications"
   - slug: "my-new-work"
   - data: {
       "title": "MY NEW WORK",
       "research_theme": "Attribution",
       "format": "Physical",
       "publication_type": "Other",
       "summary": "...",
       "external_url": "https://...",
       "links": [{"label": "GitHub", "url": "https://..."}],
       "sort": 20
     }
3. `content_create` creates a draft — call `content_publish` for the returned id.
4. If a PDF is required, call `media_upload` first and use the returned media id/object in `pdf_file`.

Do not delete or edit other content. Report the id, status, and the theme page where it will appear.
```

หมายเหตุ MCP:

- `content_create` สร้างเป็น **draft** — ต้องเรียก `content_publish`
- `content_update` ต้องมี `_rev` จาก `content_get`
- ไฟล์ PDF ใช้ `pdf_file` และ MIME ต้องเป็น `application/pdf`
- `media_upload` ส่งไฟล์เป็น base64; ไฟล์ใหญ่ใช้ CLI จะสะดวกกว่า

---

## Schema ที่ AI ต้องรู้

### publications

| Field | Type | ค่า/หมายเหตุ |
| --- | --- | --- |
| `title` | string | **required** |
| `research_theme` | select | **required**: `Attribution`, `Attachment`, `Authority`, `Adaptation` |
| `format` | select | `Physical` หรือ `Digital` (ใช้กับงาน/ผลงาน) |
| `summary` | text | คำอธิบายสั้น ใช้กับงาน |
| `authors` | string | ใช้กับ paper |
| `publication_type` | select | `White Paper/Memo`, `Academic Paper`, `Conference Proceedings`, `Journal Article`, `Technical Report`, `Preprint`, `Book Chapter`, `Other` |
| `venue` | string | ชื่อวารสาร/งานประชุม |
| `year` | integer | ปี |
| `cover` | image | รูปปก |
| `pdf_file` | file | PDF เท่านั้น |
| `external_url` | url | ลิงก์หลักของงาน |
| `links` | repeater | `label` (string) + `url` (url) |
| `sort` | integer | ลำดับในตาราง |

หน้า 4A แสดง Publication ในตาราง โดยถ้าไม่มีรูป/ผู้เขียน/ปี คอลัมน์นั้นจะถูกซ่อนอัตโนมัติ

### people

| Field | Type | หมายเหตุ |
| --- | --- | --- |
| `name` | string | required |
| `role` | string | ใช้จัดกลุ่ม (ดูตาราง role ด้านบน) |
| `role_multiline` | boolean | แสดง role หลายบรรทัด |
| `description` | text | |
| `footer` | string | |
| `initials` | string | ใช้เมื่อไม่มี portrait |
| `eyebrow` | string | |
| `portrait` | image | |
| `sort` | integer | |

### projects

ใช้กับหน้าแรก (ส่วนผลงาน/Projects)

| Field | Type |
| --- | --- |
| `title` | text (required) |
| `url` | url |
| `cover` | image |
| `background` | string |
| `hide_title` | boolean |
| `coming_soon` | boolean |
| `sort` | integer |

### research_themes

การ์ด 4A หน้าแรก/หน้า theme

| Field | Type |
| --- | --- |
| `title` | string (required) |
| `description` | text |
| `description_i18n` | string |
| `accent` | string (เช่น `var(--ag-sky)`) |
| `sort` | integer |

> การเพิ่ม theme ใหม่ = เพิ่ม entry + เพิ่มตัวเลือกใน field `research_theme` ของ `publications` + ตรวจหน้า `/Slug` — ควรให้นักพัฒนาทำ

---

## ความปลอดภัยและข้อควรระวัง

- ใช้ API token แยกสำหรับ AI และตั้งวันหมดอายุ
- อย่าให้สิทธิ์ `Schema Write` กับ AI ถ้าไม่จำเป็น
- ห้ามรัน `content permanent-delete` — ลบถาวร กู้คืนไม่ได้
- `content delete` เป็นการย้ายเข้า trash และ restore ได้ (`content restore`)
- ก่อนแก้ของเดิม ควรอ่านด้วย `content get` ก่อนเสมอ
- ถ้า AI จะแก้หลายรายการ ให้ทดสอบกับ 1 รายการก่อน แล้วตรวจหน้าเว็บ
- เนื้อหาที่ publish แล้วอาจติด cache ชั่วคราว — refresh หน้าหรือรอสักครู่

---

## แก้ปัญหาเบื้องต้น

| อาการ | สาเหตุ/วิธีแก้ |
| --- | --- |
| `401 INVALID_TOKEN` | token/login หมดอายุ → `npx emdash login` ใหม่ หรือสร้าง API token ใหม่ |
| `403 CSRF_REJECTED` | เรียก API ด้วย session cookie → ใช้ Bearer token หรือ CLI |
| `409 CONFLICT` | content ถูกแก้ระหว่างอ่าน → `content get` ใหม่แล้วใช้ `_rev` ใหม่ |
| `409 ENTRY_LOCKED` | มีคนเปิด entry ใน admin อยู่ → ปิดหน้า admin หรือรอ |
| `INVALID_MIME_FOR_FIELD` | `pdf_file` รับเฉพาะ `application/pdf` |
| Publication ไม่ขึ้นหน้า | ตรวจ `research_theme` ให้ตรง, สถานะต้อง `published`, และ refresh |
| People ไม่แสดง | `role` ไม่ตรงกลุ่มที่กำหนด |
| การ์ด 4A ไม่เปลี่ยน | แก้ `research_themes` ไม่ใช่ `publications` |

---

## ตัวอย่าง Prompt สั้น ๆ ที่ใช้บ่อย

**เพิ่มงานใหม่ในหน้า Attribution:**

```text
เพิ่ม Publication ใน collection `publications`:
title "MY WORK", research_theme "Attribution", format "Digital",
summary "...", external_url "https://...", sort 30
ใช้ EmDash CLI, ตรวจ schema ก่อน, สร้างแล้วสรุปผล
```

**แก้ชื่อ Publication:**

```text
หา Publication slug "my-work" ใน collection `publications`
อ่านด้วย content get, แล้วแก้ title เป็น "NEW TITLE"
ใช้ _rev จาก get, ห้ามแก้ field อื่น, สรุปผล
```

**เพิ่มคนใหม่:**

```text
เพิ่ม People: name "JANE DOE", role "RESEARCH AFFILIATE",
description "...", footer "AGENTHRO / RESEARCH AFFILIATE",
initials "JD", sort 13
ใช้ EmDash CLI, ตรวจ schema ก่อน, สร้างแล้วสรุปผล
```

**อัปโหลด PDF ให้ Publication:**

```text
อัปโหลดไฟล์ ./paper.pdf ด้วย `npx emdash media upload`
แล้วเอา id ที่ได้ไปใส่ใน field `pdf_file` ของ Publication id ...
อ่าน content ก่อน, ใช้ _rev, แล้ว update
```
