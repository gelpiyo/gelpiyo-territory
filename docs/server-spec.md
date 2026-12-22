# 窓口との通信 共通仕様（Web 版・Godot 版）

名前の登録・成績の送信・順位表・引き継ぎ・セーブの控えのために、αTEST の窓口（Cloud Run）と通信する部分の仕様です。
通信しない部分（ランキング点・名前の決まり・控えの中身など）は [account-ranking-spec.md](account-ranking-spec.md) にあります。

テストのコメントにある「§9」はこの文書の節の番号です（`tools/check-server.cjs`・`godot/tests/server_check.gd`）。

- **窓口の約束の正**: 管理者からもらった窓口のソース（app.js）です。この文書と app.js が食い違ったら、app.js が正しいとします。ソースはリポジトリに入れず、実行もしません。
- **にせ窓口**: `tools/mock-server.mjs`（§7）。本物の app.js と 217 の場面で照らし合わせ、返事が同じことを確かめています（2026-11-10）。installId の登録は、その後の app.js（2026-12-03 版）を読んで写したもので、この照合には入っていません。

## 0. 前提
- 接続先と板は設定ファイルに書きます（§1）。本番の URL は設定ファイル 2 か所だけに置き、この文書やテストには書きません。
- 板 `gc01_gelpiyo-territory` の値は、2026-11-10 に測ったときは最短 30 秒・最長 3,600 秒・点の上限 10,000,000・猶予 600 秒でした。開催 gc01 は 2026-11-30T14:59:59Z に終わりました。
- Web 版も Godot 版も、同じ流れ・同じ文言（§9 の表と完全一致）・同じ数値で作っています。
- Web 版が本番の窓口と通信できるのは、窓口に登録された配信元か、窓口と同じ配信元から開いたときだけです。
  - 窓口は 2026-12-03 版の app.js で CORS に対応し、管理者が一覧（環境変数 `CORS_ALLOW_ORIGINS`）に登録した配信元だけを許します。この版が本番に反映済みかと、Web 版の配信元が登録済みかは、確かめていません。
  - 登録は `https://ホスト名` の形で頼みます（パスと末尾の `/` は付けません）。`file://` で開いた画面は登録できません。
  - 同じ配信元から出すときは、`server-config.js` の baseUrl もその配信元に替えます。
  - 登録の無い配信元では、通信がすべて「つながらない」（network）になります。それでも遊べて、名前は端末に残ります。
  - `mode: "no-cors"` は使いません。通信の失敗で alert を出しません。
- **自動のテストは本番に一切つなぎません。** テストの相手は にせ窓口だけです。
  - Web: Node の vm の試験環境には fetch が無いので、「通信しない」（§2 の offline）として静かに何もしません。fetch と にせ窓口の設定を渡すのは check-server.cjs だけです。
  - Godot: `--script` で起動したテスト（メインループが SceneTree を継いだスクリプト）は、指定が無ければ offline です。にせ窓口へつなぐテストは、main の `server_override` を add_child より前に設定します。
  - 製品のコードには、URL の引数・環境変数で接続先を差し替える口を入れません（Web の URL 引数で鍵を別のサーバーへ送らせる悪用を防ぐため）。
- 端末の鍵（deviceKey）と引き継ぎコードは、ログ・console・push_warning・エラー文・テストの期待値に出しません（テストで にせ窓口が出した値を比べるのはかまいません）。
- 2D のゲームルールには触りません。make-rule-fixtures.cjs の結果も変えません。
  - Web: script.js のルールと AI の部分、endGame の点の計算、extra-rules.js
  - Godot: rules/、match_2d.gd、match_3d.gd
- 通信の返事は、startGameFromConfig / endGame / _start_game_from_config / _end_game の中では待ちません（裏で走らせます）。処理されない Promise の reject も残しません（Node のテストが落ちるため）。

## 1. 接続先の設定
- Web: `server-config.js` → `window.GelpiyoServerConfig = Object.freeze({ baseUrl: '<窓口の URL>', board: 'gc01_gelpiyo-territory', timeoutMs: 15000 });`
- Godot: `godot/data/server.json` → `{"baseUrl": "<窓口の URL>", "board": "gc01_gelpiyo-territory", "timeoutMs": 15000}`（export_presets.cfg の include_filter `data/*.json` で iOS の書き出しに入ります）。
- 接続先を変えるときは、この 2 つのファイルを同じ値にそろえます。
- baseUrl の末尾に / は付けません。読めない設定や形の違う設定は offline として扱います。

## 2. 通信の部品（API クライアント）
- Web: `server-api.js`。即時関数の中で `window.GelpiyoServer = Object.freeze({...})` を作ります。
- Godot: `godot/game/server_api.gd`。class_name なしで、preload して使います。extends Node です。HTTPRequest は 1 ノードで同時に 1 件しか送れないので、要求ごとに子として作り、終わったら queue_free します。
- 作り方: `create(config)`（Web）/ `setup(config)`（Godot）で baseUrl・board・timeoutMs・offline を受け取ります。
  - 次のときは offline です。以後の要求はすべて送らずに `{ok:false, status:0, error:'offline', message}` を返します。
    - 設定が無い。
    - offline: true。
    - Web で fetch が関数でない。
- 戻り値（両版同じキー）: 成功は `{ok: true, status, data}`、失敗は `{ok: false, status, error, message}` です。
  - status: HTTP の状態コード。つながらない・時間切れ・offline は 0 です。
  - error: 窓口の返事の `error` です。返事に無いときは手元で決めます。
    - `offline`
    - `network`: fetch が投げた、CORS、Godot の result が成功以外。
    - `timeout`: timeoutMs を過ぎた。
    - `bad_reply`: 2xx なのに、本文が JSON のオブジェクトでない。
    - `http_<状態コード>`: 2xx 以外で、本文に error が無い。
  - message: §9 の理由の文言（reason.*）です。窓口の message は画面に出しません。
- 送り方:
  - 本文があるときだけ `Content-Type: application/json`、鍵を渡したときだけ `Authorization: Bearer <鍵>` を付けます。GET は本文なしです。
  - パスに入れる board・runId は、Web は encodeURIComponent、Godot は uri_encode で包みます。
- 時間切れ: Web は AbortController があれば使います（vm の中には無いので、無ければ時間切れなしで送ります）。Godot は HTTPRequest.timeout = timeoutMs / 1000 です。Godot の通信テストには --fixed-fps を付けません（時間切れが正しく働かなくなるため）。
- 関数は次のものだけです（around・border・overall・events・ping・GET /v1/me・GET /v1/save は作っていません）。
  | Web / Godot | 送るもの | 成功の data（app.js の形） |
  |---|---|---|
  | register(name, installId) / register | POST /v1/players `{name, installId}` | 201 `{playerId, name, deviceKey, recoveryCode}`。同じ installId の送り直しは 200 で `replayed: true` も付く（§3.1） |
  | rename(key, name) / rename | PATCH /v1/me `{name}` | 200 `{playerId, name}` |
  | reissueCode(key) / reissue_code | POST /v1/me/code（本文なし） | 200 `{recoveryCode}`（前のコードは使えなくなる） |
  | recover(code) / recover | POST /v1/recover `{code}` | 200 `{playerId, name, deviceKey, save}`。save は null か `{data, appVersion, savedAt, updatedAt, size}`（data は JSON の文字列）。コードは変わらず使い続けられる。同じ番号の前の端末の鍵はすべて消える |
  | putSave(key, dataText) / put_save | PUT /v1/save `{data, appVersion, savedAt}`（savedAt は今の ISO 文字列） | 200 `{ok: true, size, updatedAt}` |
  | startRun(key) / start_run | POST /v1/challenge/{board}/runs `{appVersion}` | 201 `{runId, startedAt, attempts}` |
  | finishRun(key, runId, payload) / finish_run | POST /v1/challenge/{board}/runs/{runId}/finish `{value, cleared, detail}` | 200 `{accepted, improved, best, attempts, clears}`。best が null でなければ `rank, participants` も |
  | top() / top | GET /v1/challenge/{board}/top?limit=100 | 200 `{board, rows: [{rank, playerId, name, title, frame, best}]}` |
  | myEntry(key) / my_entry | GET /v1/challenge/{board}/me | 200 `{exists:false, attempts, clears, history}` か `{exists:true, name, attempts, clears, history, best}`。best が null でなければ `rank, participants` も |
- appVersion: Web は `"gelpiyo-territory-web"`、Godot は `"gelpiyo-territory-godot"` です。
- 窓口の主な断り（app.js）:
  - 400: bad_json / bad_name / bad_code / bad_data / bad_value / bad_cleared / bad_detail / bad_install_id
  - 401: no_key / bad_key
  - 404: not_found / no_player / code_not_found / no_board / no_event / no_run
  - 405: bad_method
  - 409: not_open / already_done / too_short / too_long / closed / too_high
  - 413: too_large
  - 429: too_many
  - 500: server
- 送り直してよい失敗（retryable）: network・timeout・bad_reply・server・http_429（本文に error の無い 429。Cloud Run が混雑時に返す）・status が 500 以上。offline と窓口の too_many は送り直しません。

## 3. 端末に置くデータ
### 3.1 アカウント
- Web は `localStorage["gelpiyo-account"]` に `{version: 1, name, playerId, deviceKey, transferCode, serverName, installId}` を置きます。
- Godot は `user://account.json` に `{version: 1, name, player_id, device_key, transfer_code, server_name, install_id}` を置きます。
- serverName は、窓口が最後に受け付けた名前です（未登録なら null）。
  - 読み込みでは、文字列以外を null にします。
  - 書き込みは、渡したキーだけ差し替えてほかは残します（Web `writeAccount(fields)`、Godot も同じ）。
- 登録済み ＝ deviceKey が空でない文字列。
- 同期が要る ＝ name が空でなく、かつ（未登録 または name ≠ serverName）。
- 鍵が使えないと分かったとき（どの通信でも、error が bad_key・no_key・no_player）は、deviceKey・playerId・serverName を null に戻します。
  - name と transferCode は残します（コードで前の登録を取り戻せるため）。
  - 次の同期で新しく登録されます。
- installId は、登録の返事が届かなかったときに、送り直しでアカウントが増えないようにするための値です。
  - 登録を送る前に、推測できない乱数（16 バイトを 16 進の 32 文字にしたもの）で作り、端末に保存します。保存できなければ登録を送りません。
  - 登録できるまで同じ値を使います。窓口は、最初の登録から 24 時間以内なら同じ番号にまとめ、鍵と引き継ぎコードを出し直します（前の返事の鍵とコードは使えなくなります）。24 時間を過ぎた送り直しでは新しい番号になります。
  - 登録できたとき・引き継いだときに null に戻します。残すと、別の端末へ引き継いだ後の登録し直しで、窓口が引き継ぎ先の鍵を消してしまうためです。
  - 読み込みでは、窓口が受け付ける形（英数字と `_`・`-` で 16〜64 文字）でなければ null にします。ログや文言には出しません。
- アカウントは控えに入れません。

### 3.2 送り残しの結果
- Web は `localStorage["gelpiyo-pending-finish"]` に `{version: 1, items: [{runId, payload}]}` を置きます。
- Godot は `user://pending_finish.json` に `{version: 1, items: [{run_id, payload}]}` を置きます。
- payload は、窓口へ送る `{value, cleared, detail}` そのものです。最大 5 件で、古いものから捨てます。
- Godot は `godot/tests/test_storage.gd` の FILES に入れています。

### 3.3 中断データ
- Web と Godot の中断データには `ranking` があります。Web は `{runId, startedAt, error}`、Godot は `{run_id, started_at, error}` で、値は文字列か null です。
- キーが無い古いデータや形の違うデータは、「札なし・error null」として読みます（既存の検証は壊しません）。
- error に入るもの:
  - `no_name`: 名前が無いまま始めた。
  - 札の取得に失敗したときの error（not_open・network など）。
  - null。

## 4. 名前の決まり（窓口に合わせる）
- 窓口は `String(name).trim()` のあと、**UTF-16 の長さ**が 1〜20 なら受け付けます。端末の validateName も同じ数え方です（account-ranking-spec.md の §4）。
- normalizeName（前後の空白の取り方）は端末の決まりのままです。窓口が返した name を、端末の name と serverName にそのまま入れます。

## 5. 流れ
- Web: `online.js`（`window.GelpiyoOnline`）。
- Godot: `godot/game/online.gd`（extends Node、main の子）。
- 画面とのつなぎは script.js / main.gd です。引き継ぎコードと引き継ぎの欄は、Godot では `godot/ui/transfer_sections.gd` です。

### 5.1 同期 syncAccount
1. 名前が空、または API が offline → 何もしません（`{ok: true, skipped: true}`）。
2. 未登録 → installId を用意し（§3.1）、register(name, installId)。
   - 成功したら、name と serverName に data.name、playerId と deviceKey、transferCode に data.recoveryCode を保存します。
   - 続けて控えを送ります（§5.8、待ちません）。
   - `replayed: true` の返事の name は最初に送った名前なので、端末の name は変えずに serverName だけ入れ、違っていれば続けて rename を送ります。
   - 結果には `registered: true` が入ります。
3. name ≠ serverName → rename(deviceKey, name)。成功したら name と serverName に data.name を入れます。
4. 走っている間にもう一度呼ばれたら、新しく送らずに同じ結果を待って返します。
- 呼ぶ所: 名前の画面の「決定」、AI 戦を始めた直後（札の前）、ランキング画面を開いたとき。

### 5.2 名前の画面
- 「決定」を押したとき:
  1. validateName でエラーなら、表示して画面に留まります。
  2. 端末に保存します。失敗なら「この端末に名前を保存できませんでした。」と出して留まります。
  3. 同期が要らない、または API が offline → すぐ閉じて、開いた画面へ戻ります。
  4. 同期が要る → account.sending を出し、入力とボタンを押せなくして syncAccount を待ちます。
     - 初めての登録が成功 → 閉じずに引き継ぎコードの欄を出し、account.registered を表示します。ボタンは押せる状態に戻します（「閉じる」で戻ります）。
     - 名前の変更が成功 → 閉じて戻ります。
     - 失敗 → 留まって account.syncFailed を出します（{reason} は理由の文言）。ボタンは押せる状態に戻します。
- 登録済みなら「引き継ぎコード」の欄（§5.7）を出します。「ほかの端末から引き継ぐ」の欄（§5.7）はいつでも出します。どちらも対局前の形（§5.3）では出しません。
- 返事を待つ間に画面が閉じられても、落ちたり勝手に画面を移ったりしません（返事を書く前に、その画面が同じ回のまま開いているかを確かめます）。

### 5.3 AI 戦を始めるとき
- **名前を勧める**: 設定の画面の「対局開始」（Web の設定フォームの送信、Godot の `_on_setup_submit`）で、AI 戦かつ名前が空のときだけ、対局を始める前に名前の画面を「対局前の形」で開きます。「最初から」「同じ設定で再戦」「つづきから」では勧めません。
  - 説明の下に gate.text を出します。
  - ボタンは次の 3 つです。既存の「閉じる」は、対局前の形では出しません。
    - gate.back: 設定の画面へ戻ります（始めません）。
    - gate.skip: そのまま始めます。
    - 「決定」: 検証→保存→すぐ対局を始めます。同期と札は裏で行い、待ちません。
- **札**: 新しく始めた AI 戦（startGameFromConfig / _start_game_from_config で始まったものすべて。再開は除く）では、盤を作った後（gameStarted = true の後）に裏で次を行います。
  1. 名前が空 → 札を取りに行かず、対局の ranking.error を `no_name` にします。
  2. 送り残し（§3.2）があれば先に送ります（§5.9）。待ってかまいません。失敗しても先へ進みます。
  3. syncAccount → 登録済みなら startRun(deviceKey)。
  4. 成功 → ranking.runId / startedAt を入れます。失敗 → ranking.error にその error を入れます（offline なら `offline`）。
  - 返事はその対局にだけ結びつけます。Web の gameSession、Godot の game_session で確かめ、中断・再戦・別の対局の後に届いた返事は捨てます。
- 人間同士の対局と、再開した対局では札を取りません。

### 5.4 中断と再開
- 中断の保存に ranking（§3.3）を入れます。
- 「つづきから」では札を取り直さず、持っている ranking をそのまま使います。
- 中断を保存したら控えを送ります（§5.8）。

### 5.5 対局が終わったとき
- 結果画面:
  - 注記（Web `#result-ranking-note`、Godot `_result_note`）には buildChallengeResult の note を出します（account-ranking-spec.md の §3）。
  - その下の行（Web `#result-ranking-status`、Godot Label）に、送った結果を出します。status が ranked 以外なら、この行は空で隠します。
- ranked のとき、この行は次のようになります。
  - ranking.runId があり登録済み → result.sending を出し、裏で finishRun(deviceKey, runId, {value, cleared: true, detail}) を送ります（value・detail は account-ranking-spec.md の §1・§3 の計算）。
    - 成功: improved なら result.improved。improved でなく best があれば result.sent。best が null なら result.sentPlain。
    - already_done → result.sentPlain（前の送信が届いていた）。
    - retryable の失敗 → 送り残し（§3.2）に入れて result.failedRetry。
    - それ以外の失敗 → result.failed。
  - runId なしで error が `no_name` → result.noName。`not_open` → result.notOpen。それ以外（失敗・まだ返事が来ていない・offline）→ result.noTicket。
- 返事が来たとき、結果画面が同じ対局のものなら行を書き換えます（別の対局になっていたら書きません）。「結果を見る」で開き直しても同じ対局の行を出し、もう一度は送りません。
- 対局が終わったら、status に関係なく控えを送ります（§5.8）。

### 5.6 ランキング画面
- 開くたびに次を行います。
  1. 状態の行に ranking.loading を出します。
  2. syncAccount。
  3. 送り残しを送ります（§5.9）。
  4. top() と、登録済みなら myEntry(deviceKey) を並べて送ります。
- top が成功 → renderRanking(rows, playerId) で描き、状態の行は空で隠します。top が失敗 → 一覧は空にし、状態の行に ranking.loadFailed を出します。
- 自分の行（「あなた：{名前}」の下。Web `#ranking-my-best`、Godot Label）:
  - myEntry が成功して best がある → ranking.myBest。
  - myEntry が成功して best が無い → ranking.myNone。
  - 名前はあるが未登録 → ranking.unregistered。
  - それ以外（名前なし・失敗・offline）→ 空で隠します。
- 閉じた後・開き直した後に届いた古い返事は捨てます（依頼ごとの番号で確かめます）。

### 5.7 引き継ぎコードと引き継ぎ（名前の画面の中）
- 「引き継ぎコード」の欄（登録済みのとき）:
  - 中身は、見出し code.heading、コード（transferCode。無ければ code.none）、説明 code.help、ボタン code.copy・code.reissue、知らせの行です。
  - コピー: Web は navigator.clipboard.writeText（無い・失敗したら失敗）、Godot は DisplayServer.clipboard_set を使います。成功なら code.copied、失敗なら code.copyFailed です。
  - 出し直す: 1 回目で code.reissueWarn とボタン code.reissueConfirm を出します。2 回目で reissueCode(deviceKey) を送ります。
    - 成功 → transferCode を保存して code.reissued。
    - 窓口は前のコードを消してから返事をするので、処理が済んだか分からない失敗は code.reissueUnknown にします。retryable な失敗（network・timeout・bad_reply・server・http_429・status 500 以上）と、2xx なのに recoveryCode が無い返事（{reason} は bad_reply の理由）がこれに当たります。
    - それ以外の失敗（端末に鍵が無い・offline・bad_key など）は code.reissueFailed です。
    - 失敗のときは、どちらも transferCode と表示中のコードを変えません。
- 「ほかの端末から引き継ぐ」の欄（対局前の形以外はいつでも）:
  - 中身は、見出し recover.heading、説明 recover.help、入力（placeholder recover.placeholder）、ボタン recover.button、知らせの行です。
  - 入力を normalizeTransferCode で整形します。無効ならその message を出します。
  - 1 回目で recover.confirmText とボタン recover.confirm を出し、2 回目で recover(整形したコード) を送ります。待つ間は account.sending を出し、入力とボタンを押せなくします。
  - 成功して save が null でないとき:
    1. save.data を JSON として読み、parseSaveSnapshot(…, 自分の platform) にかけます。
    2. 読めない・app が違う → **鍵を保存せずに** recover.otherApp を出します（GELPIYO WORLD の控えをこのゲームで上書きしないため）。
    3. 新しい版・形が違う → その message を出し、鍵は保存しません。
    4. ok → 控えで端末のデータを置き換えます（restore。失敗したら元に戻します）。
    5. アカウントを `{name ← data.name, serverName ← data.name, playerId, deviceKey, transferCode ← 整形したコード}` で保存し、recover.done を出します。suspendedDropped なら、続けて recover.suspendedDropped を 1 行で出します。
  - 成功して save が null → 端末のデータはそのままにし、アカウントだけ保存して recover.doneNoSave を出します。
  - 失敗 → recover.failed。
  - 引き継いだら、タイトルの名前の行・名前の画面・テーマ・記録の表示を描き直します。

### 5.8 控えを自動で送る（PUT /v1/save）
- 送る時: 対局が終わったとき・中断を保存したとき・初めて登録できたとき。登録済みで、offline でないときだけです。
- 中身: 控え（Web collectSaveSnapshot、Godot SaveBackup の collect）を JSON の文字列にしたもの。
  - UTF-8 のバイト数が 512 × 1024 を超えたら送らず、警告をログに出します。
  - Web の vm には TextEncoder が無いので、バイト数は自前の関数（utf8ByteLength）で数えます。
- 前に送れた文字列と同じなら送りません。
- 同時に送るのは 1 つだけです。送っている間に次が来たら、終わってから最新を 1 回だけ送ります。
- retryable の失敗なら、60 秒後にもう一度送ります（タイマーは 1 つだけ）。
- 失敗は画面に出さず、警告をログに出します（鍵は出しません）。bad_key などは §3.1 のとおりに扱います。

### 5.9 送り残しを送る
- 送り残し（§3.2）を古い順に finishRun で送ります。
  - 成功・already_done・retryable でない失敗 → その件を消します。
  - retryable の失敗 → 残して次の件へ進みます（次の機会にまた送ります）。
- 登録済みでなければ何もしません。同時に 2 つは走らせません。

## 6. （欠番）

## 7. にせ窓口
- `node tools/mock-server.mjs [--port N] [--cors] [--web <dir>]` で 127.0.0.1 に立ち、標準出力に `LISTEN <port>` を出します。
- データはメモリだけに置きます。このゲームが使う入口・状態コード・error・検証・返事の形は app.js と同じです（overall・claim・inbox・feedback は無し）。挑戦の回数（attempts）だけは、2026-12-03 版の app.js では結果を受け付けたときに数えますが、にせ窓口は札を渡すときに数えます（アプリは attempts を使いません）。
- 板の既定値は、最短 60 秒・最長 3,600 秒・点の上限 5,000,000・猶予 600 秒です（本番の測った値とは違います。テストから /_test/config で変えられます）。
- テスト用の入口:
  - GET /_test/state
  - POST /_test/reset
  - POST /_test/config（minSec・maxSec・maxValue・graceSec・eventStart・eventEnd・recoverLimit）
  - POST /_test/clock `{advanceSec}`
  - POST /_test/fail `{count, mode: "status"|"hang"|"drop"|"lost", status, error}`（lost は入口の処理を最後まで行ってから、返事を送らずに接続を切ります）
  - POST /_test/rows `{rows: [{name, best}]}`
- `--cors` は、ブラウザで別の配信元から確かめるときに使います。
- `--web <dir>` は、同じ配信元で静的ファイルも返します。`/server-config.js` だけは baseUrl を '' にした設定を返すので、ブラウザの画面が にせ窓口とつながります。

## 8. テスト
- Web: `node tools/check-server.cjs`
  - にせ窓口を子プロセスで起動し、load-web-engine の試験環境に Node の fetch・AbortController と、にせ窓口向けの GelpiyoServerConfig（timeoutMs は短く）を渡します。
  - §2・§5 の流れを確かめます。失敗の注入・時間切れ・鍵が使えない・送り残し・控えを重ねて送らない・引き継ぎで別のアプリの控えを断る、も含みます。
  - 全部通ったら、§9 の文言を `godot/tests/fixtures/server_texts.json`（`{"version": 2, "texts": {キー: 文言}}`）に書き出します。
- Godot: `node tools/check-server-godot.cjs [--resolution 195x422]`
  - にせ窓口を起動し、`godot --path godot --script res://tests/server_check.gd -- --server=http://127.0.0.1:<port>` を待ってから止めます。--fixed-fps は付けません。
  - server_check.gd は、user 引数 `--server=<URL>` を main.server_override に入れてから add_child します。保存データは TestStorage で退避・復元します。
  - server_texts.json の文言と自分の文言を照らし合わせます。
  - 画面の拡大率が 1 でない状態も確かめるため、`--resolution 195x422` や `--resolution 293x633` でも流します。
- ほかの Godot のテスト（account_ranking_check.gd など）は offline のまま通ります。Godot のテストは保存データを共有するので、同時に 1 本だけ流します。
- `node tools/make-rule-fixtures.cjs` の結果（ルールの照合データ）は、通信の部分を変えても変わらないことを確かめます。
- ブラウザ: `node tools/mock-server.mjs --web .` で立てたにせ窓口を同じ配信元として開き、名前の登録・コード・ランキング・結果の行を目で確かめます。

## 9. 文言（完全一致。キーは server_texts.json と両版の定数で同じにする）
| キー | 文言 |
|---|---|
| gate.text | ランキングに参加するには、名前を決めてから始めてください。決めずに始めることもできます（その対局はランキングに送りません）。 |
| gate.back | 戻る |
| gate.skip | 決めずに始める |
| account.sending | サーバーに送っています… |
| account.registered | 登録しました。引き継ぎコードを控えておいてください。 |
| account.syncFailed | 名前はこの端末に保存しました。サーバーには届かなかったため、あとでもう一度送ります（{reason}）。 |
| code.heading | 引き継ぎコード |
| code.none | （ありません） |
| code.help | 機種変更やアプリの入れ直しのときに、このコードで記録を引き継げます。控えておいてください。 |
| code.copy | コピー |
| code.copied | コピーしました。 |
| code.copyFailed | コピーできませんでした。コードを書き写してください。 |
| code.reissue | 出し直す |
| code.reissueWarn | 出し直すと、今のコードは使えなくなります。 |
| code.reissueConfirm | 出し直す（確定） |
| code.reissued | 新しいコードにしました。控えておいてください。 |
| code.reissueFailed | 出し直せませんでした（{reason}）。 |
| code.reissueUnknown | 出し直せたか確かめられませんでした（{reason}）。今のコードは使えなくなっているかもしれません。もう一度「出し直す」を押して、新しいコードを控えてください。 |
| recover.heading | ほかの端末から引き継ぐ |
| recover.help | ゲルぴよ陣取りで控えた引き継ぎコードを入れてください。引き継ぐと、前の端末ではランキングに参加できなくなります。この端末の対局の記録・中断中の対局・テーマは、引き継いだ控えで置き換わります。 |
| recover.placeholder | XXXX-XXXX-XXXX |
| recover.button | 引き継ぐ |
| recover.confirmText | 本当に引き継ぎますか？ |
| recover.confirm | 引き継ぐ（確定） |
| recover.done | 引き継ぎました。 |
| recover.doneNoSave | 引き継ぎました（控えはありませんでした）。 |
| recover.suspendedDropped | 別の機種で中断した対局は引き継げませんでした。 |
| recover.otherApp | このコードは、ゲルぴよ陣取りのものではありません。 |
| recover.failed | 引き継げませんでした（{reason}）。 |
| result.noName | 名前を決めると、次の対局からランキングに参加できます。 |
| result.noTicket | 対局を始めたときにサーバーにつながらなかったため、ランキングに送れません。 |
| result.notOpen | ランキングの開催期間外のため、送れません。 |
| result.sending | ランキングに送っています… |
| result.improved | ランキングに送りました。自己ベストを更新しました（{rank}位／{participants}人中）。 |
| result.sent | ランキングに送りました（自己ベスト {best}・{rank}位／{participants}人中）。 |
| result.sentPlain | ランキングに送りました。 |
| result.failed | ランキングに送れませんでした（{reason}）。 |
| result.failedRetry | ランキングに送れませんでした（{reason}）。次にランキングを開いたときか、次のAI戦を始めたときに、もう一度送ります。 |
| ranking.loading | 読み込んでいます… |
| ranking.loadFailed | 順位表を読み込めませんでした（{reason}）。 |
| ranking.myBest | 自己ベスト {best}（{rank}位／{participants}人中） |
| ranking.myNone | まだ記録がありません。AIとの対局に勝つと記録されます。 |
| ranking.unregistered | サーバーにまだ登録されていません。 |
| reason.offline | サーバーにつながりませんでした |
| reason.network | サーバーにつながりませんでした |
| reason.timeout | サーバーから返事がありませんでした |
| reason.badName | 名前を受け付けてもらえませんでした |
| reason.badKey | この端末の登録が使えなくなっています（別の端末で引き継いだ可能性があります） |
| reason.notOpen | ランキングの開催期間外です |
| reason.closed | 受け付けの期間が終わっています |
| reason.tooShort | 対局が短すぎます |
| reason.tooLong | 対局を始めてから時間がたちすぎています |
| reason.tooHigh | 点が上限を超えています |
| reason.alreadyDone | この対局はもう送ってあります |
| reason.noRun | この対局の札が見つかりません |
| reason.badCode | 引き継ぎコードが正しくありません |
| reason.codeNotFound | この引き継ぎコードは見つかりませんでした |
| reason.tooMany | 試した回数が多すぎます。しばらく待ってからもう一度お試しください |
| reason.other | サーバーで問題が起きました：{error} |

- error から理由のキーへの対応:
  - offline → reason.offline、network → reason.network、timeout → reason.timeout
  - bad_name → reason.badName
  - no_key・bad_key・no_player → reason.badKey
  - not_open → reason.notOpen、closed → reason.closed
  - too_short → reason.tooShort、too_long → reason.tooLong、too_high → reason.tooHigh
  - already_done → reason.alreadyDone、no_run → reason.noRun
  - bad_code → reason.badCode、code_not_found → reason.codeNotFound、too_many → reason.tooMany
  - それ以外 → reason.other（{error} に error の名前）
- {best} は formatRankPoints（例「384,210点」）です。{rank}・{participants} は整数（カンマなし）です。

## 10. ファイル
- Web:
  - `server-config.js`（§1）、`server-api.js`（§2）、`online.js`（§5）
  - index.html では `ranking.js` `account.js` の後、`script.js` の前に、server-config.js → server-api.js → online.js の順で読みます。tools/load-web-engine.cjs の読み込み一覧も同じ順です（fetch の無い vm で読んでも何もしません）。
  - どれも即時関数で包み、最上位に const を置きません（script.js の名前とぶつかると全体が動かなくなるため）。
  - テスト: `tools/check-server.cjs`、`tools/mock-server.mjs`
- Godot:
  - `godot/data/server.json`（§1）、`godot/game/server_api.gd`（§2）、`godot/game/online.gd`（§5）、`godot/ui/transfer_sections.gd`（§5.7 の画面）
  - テスト: `godot/tests/server_check.gd`、`tools/check-server-godot.cjs`
