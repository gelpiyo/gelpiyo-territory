# アカウント・ランキング（通信しない部分）共通仕様

Web 版（index.html / script.js / style.css）と Godot 版（`godot/`）の両方に、**同じ仕様・同じ文言・同じ数値**で入れています。
窓口（サーバー）との通信は [server-spec.md](server-spec.md) にまとめています。

テストのコメントにある「§1〜§7」はこの文書の節の番号です（`tools/check-account-ranking.cjs`・`godot/tests/account_ranking_check.gd`）。

## 0. 前提
- ランキングは αTEST の窓口（Cloud Run）に相乗りします。接続先は [server-spec.md](server-spec.md) の §1 を見てください。
- ランキングの板は 1 つです（すべての盤面をまとめて比べます）。対象は AI 戦だけで、人間同士の対局は送りません。
- 記録するのは「最後まで打ち切って勝った対局」です。
- 順位は「ランキング点 ＝ 得点 ×（3,600 − 対局秒数）× AI の強さ（適当1・弱い1・普通2・強い3）」の高い順です。窓口は最高点（整数）だけで順位を出すので、この値をそのまま送ります。値から得点・時間・強さには戻せません（戻す処理はありません）。対象は 60 分未満の対局だけです。
- 板は窓口に `gc01_gelpiyo-territory`（開催 gc01）として作られています。2026-11-10 に測った設定は、最短 30 秒・最長 3,600 秒・点の上限 10,000,000・猶予 600 秒です。開催 gc01 は 2026-11-30T14:59:59Z に終わりました。
- 送る点は「結果画面の自分の点」です（2D: 駒の数＋陣×3、エキストラ: 駒＋平面陣×3＋立方陣×9）。
- セーブの控えも対象です。自動でサーバーへ送り、引き継ぎのときに戻します（§7、送り方は server-spec.md の §5.8）。
- 2D のゲームルール（rules / match / script.js のルール部分）には触りません。

## 1. ランキング点（Web・Godot で完全一致）
定数: `RANK_TIME_LIMIT_SEC = 3600`、`AI_WEIGHT = {random:1, easy:1, normal:2, hard:3}`（random は「適当」）
- 秒数 sec = max(0, round(playMs / 1000))。round は結果画面の「対局時間」表示と同じ丸めです（Web: Math.round、Godot: roundi。正の数の 0.5 は切り上げ）。
- value = score × (3600 − sec) × AI_WEIGHT[ai]
- 次のときは無効です（Web: null、Godot: -1）。
  - score が 0 以上の整数でない。
  - ai が random・easy・normal・hard 以外。
  - playMs が有限の数でない。
  - sec ≥ 3600（60 分以上は対象外）。
- 「整数」は 2^53 − 1（9,007,199,254,740,991）以下に限ります。Web の `Number.MAX_SAFE_INTEGER`、Godot の定数 `MAX_SAFE_INTEGER` です。score や計算した value がこれを超えるときも無効です（Web では正確な整数にならず、Godot の int ではあふれるため）。実際の得点は最大でも数百なので起きません。
- 試験値（両方のテストに入れています）:
  | score | playMs | ai | value |
  |---|---|---|---|
  | 45 | 754300 | hard | 384210 |
  | 45 | 754300 | easy | 128070 |
  | 45 | 754300 | random | 128070 |
  | 45 | 120000 | normal | 313200 |
  | 0 | 0 | easy | 0 |
  | 10 | 1500 | normal | 71960 |
  | 312 | 3599400 | hard | 936 |
  | 312 | 3599500 | hard | 無効（round で 3600 秒） |
  | 50 | 3600000 | easy | 無効 |
  | 462 | 0 | hard | 4989600 |
  | 5 | -5000 | easy | 18000（sec は 0 に切り上げ） |
  | -1 / 1.5 | 0 | hard | 無効 |
  | 5 | 0 | "x" | 無効 |
  | 5 | NaN | hard | 無効（Web のみ。Godot は playMs が int なので対象外） |

## 2. ランキング点の表示 formatRankPoints(value)
- value が 0 以上の整数なら、3 桁ごとに半角カンマを入れて末尾に「点」を付けます。例: 384210 → "384,210点"、0 → "0点"、4989600 → "4,989,600点"。
- それ以外（負・小数・null・文字列など）は "-" です。
- §1 と同じく、2^53 − 1 を超える数も "-" にします（Web の指数表記「1e+21点」や Godot の int のあふれを出さないため）。

## 3. 対局の判定 buildChallengeResult(input)
入力（Web はオブジェクト、Godot は同じキーの Dictionary。キー名はキャメルケースで両方同じ）:
```
{ "vs": "ai"|"human", "side": "first"|"second", "ai": "random"|"easy"|"normal"|"hard",
  "mode": "simple"|"event"|"extra", "board": "11x11" | "<イベントのマップ名>" | "9x9x9",
  "guide": true|false, "resumed": true|false, "playMs": 整数,
  "self": {"pieces":n,"regions":n,"cubes":n,"total":n},
  "opponent": {"pieces":n,"regions":n,"cubes":n,"total":n} }
```
- self は人間側（AI 戦のときは設定の「あなたの手番」側）、opponent は AI 側です。2D は regions = 陣の数、cubes = 0。エキストラは regions = 平面陣、cubes = 立方陣です。
- board は、シンプルが "9x9" / "11x11" / "13x13"（半角 x、列×行）、イベントがマップ名そのまま、エキストラが "9x9x9" です。
- resumed は「中断から再開した対局か」です。新しく始めたら false、「つづきから」で再開したら true で、その対局が終わるまで保ちます。

出力:
```
{ "status": "ranked"|"lost"|"overtime"|"excluded", "note": 文言, "cleared": bool,
  "value": 整数|null, "playMs": 整数, "detail": {...}|null }
```
- 判定は次の順です。
  1. vs が "ai" 以外 → "excluded"（cleared false、value null、detail null）。
  2. self.total ≤ opponent.total（負け・引き分け）→ "lost"。
  3. 勝ちでも sec ≥ 3600 → "overtime"（cleared false）。
  4. それ以外 → "ranked"（cleared true）。
- AI 戦なら value は §1 の value(self.total, playMs, ai) です（overtime や無効なら null）。detail は次の形で、overtime・lost でも作ります（キーの綴りは厳守）。
```
{ "app":"gelpiyo-territory", "v":1, "mode":…, "board":…, "ai":…, "side":…, "guide":…, "resumed":…,
  "sec": §1 の sec, "self": {pieces,regions,cubes,total}, "opponent": {pieces,regions,cubes,total} }
```
- detail.sec は、§1 の sec が 2^53 − 1 以下の 0 以上の整数にならないとき（playMs が無限大・NaN・大きすぎる数）は null です。
- note（画面に出す文言。完全一致）:
  - ranked: 「ランキングの対象です（ランキング点 {formatRankPoints(value)}）。」 例「ランキングの対象です（ランキング点 384,210点）。」
  - lost: 「ランキングの対象は、AI戦で勝った対局だけです。」
  - overtime: 「60分以上かかった対局は、ランキングの対象外です。」
  - excluded: 「人間同士の対局は、ランキングの対象外です。」
- ranked のときに窓口へ送った結果は、note の下の別の行に出します（server-spec.md の §5.5）。

## 4. 名前（プレイヤー名）
- normalizeName: 前後の空白（半角スペース・タブ・改行・全角スペース U+3000）を取り除きます。中の空白はそのままです。
- validateName(raw) → {ok, name, error, message}
  - 空 → error "empty"、message「名前を入力してください。」
  - 制御文字（U+0000〜U+001F、U+007F）を含む → "bad_char"、「名前に使えない文字が含まれています。」
  - 21 文字以上 → "too_long"、「名前は20文字までです。」
    - 文字数は窓口と同じく **UTF-16 の長さ**で数えます（Web: `name.length`、Godot: `name.to_utf16_buffer().size() / 2`）。絵文字など（サロゲートペア）は 1 つで 2 文字です。例: 絵文字 10 個は ok、11 個は too_long。
  - 判定は empty → bad_char → too_long の順です。ok のとき name は正規化した文字列、error と message は "" です。
- 名前は重なってかまいません（見分けは窓口が出す playerId で行います）。
- 窓口が返した name を、端末の name と serverName にそのまま入れます（server-spec.md の §4）。

## 5. 引き継ぎコードの整形 normalizeTransferCode(raw) → {ok, code, message}
- 全角英数（U+FF10–FF19、U+FF21–FF3A、U+FF41–FF5A）を半角にします。空白（半角・全角・タブ）とハイフン類（- U+2010 U+2011 U+2012 U+2013 U+2212 U+FF0D）は取り除き、英字は大文字にします。
- 残りが [A-Z0-9] ちょうど 12 文字なら ok で、code は "XXXX-XXXX-XXXX" です。それ以外は ok false、message「引き継ぎコードは英数字12文字です。」、code "" です。
- 例: "abcd efgh jk23" → "ABCD-EFGH-JK23"、"ＡＢＣＤ－ＥＦＧＨ－ＪＫ２３" → 同じ、"ABCD-EFGH-JK2" → 無効。
- 名前の画面の「ほかの端末から引き継ぐ」で使います（server-spec.md の §5.7）。

## 6. 端末に置くアカウント（セーブとは別の場所）
- 置き場所: Web は localStorage のキー "gelpiyo-account"、Godot は "user://account.json" です。
- 中身: Web は {version:1, name, playerId, deviceKey, transferCode, serverName, installId}、Godot は {version:1, name, player_id, device_key, transfer_code, server_name, install_id} です。
  - name 以外は、窓口から受け取るまで null です。
  - 書き込みは渡したキーだけ差し替え、ほかの値は消しません。
  - 各項目の意味は server-spec.md の §3.1 にあります。
- 読み込んだデータが壊れていたら既定値（name ""、他 null）にします。
- 書き込みに失敗したとき、Web は try/catch で {ok:false, message「この端末に名前を保存できませんでした。」} を返します。Godot は push_warning（パス付き）を出し、同じ戻り値を返します。
- アカウントはセーブの控えに入れません。

## 7. セーブの控え（中身を作る・読み戻す）
控えの JSON（キーの綴りは厳守）:
```
{ "app":"gelpiyo-territory", "schema":1, "platform":"web"|"godot", "createdAt": ミリ秒,
  "theme": "light"|"dark"|null,
  "history": [ {"finishedAt": ミリ秒, "offsetS": 整数|null, "summary": 文字列, "rows": [[文字列,文字列], ...]} ]  ← 最大5件・新しい順,
  "suspended": null | {"platform":"web"|"godot", "game": {各版の中断データそのまま}} }
```
- 対局の記録は次のように対応させます。
  - Web {finishedAt, summary, rows} ↔ 共通 {finishedAt, offsetS:null, summary, rows}
  - Godot {finished_at, offset_s, summary, rows} ↔ 共通 {finishedAt, offsetS, summary, rows}（offsetS が null なら offset_s を書かない）
- theme は、Web が localStorage の "gelpiyo-theme"（無ければ null）、Godot が settings.cfg の "theme"（"" なら null）です。
- parseSaveSnapshot(snapshot, platform) → {ok, message, theme, history, suspended, suspendedDropped}
  - オブジェクトでない・app が違う → ok false、「このゲームの控えではないため、読み込めません。」（GELPIYO WORLD など別アプリの控えを入れないため）
  - schema が 1 より大きい → ok false、「新しい版の控えのため、読み込めません。アプリを更新してください。」
  - schema が 1 でない（その他）→ ok false、「控えの形が正しくないため、読み込めません。」
  - history は形の正しいものだけを最大 5 件にします。theme は light / dark 以外を null にします。
  - suspended は、platform が一致し game がオブジェクトのときだけ返します。platform が違えば suspended は null、suspendedDropped は true です（別の機種で中断した対局は引き継げません）。
- 読み戻し（restore）は「端末のデータを控えで置き換える」処理です。
  - 記録は丸ごと置き換えます。
  - 中断データは、控えに無ければ消します。各版の既存の検証（Web: readSavedGame 相当、Godot: SaveStore.read_saved_game 相当）を通らない中断データも捨てます。
  - テーマも置き換えます。
  - アカウントには触りません。
- 控えの JSON の文字列は 512 KiB 以下です（中断データと記録 5 件なら十分小さい）。512 KiB を超えたら送りません（server-spec.md の §5.8）。

## 8. 画面（文言は完全一致）
### タイトル画面（「対局の記録」の下）
- 小さいボタン「ランキング」→ ランキング画面（閉じるとタイトルへ戻る）
- 行「プレイヤー名：{名前}」。未設定なら「プレイヤー名：未登録」（控えめな文字）。
- 小さいボタン「名前を決める」（未設定のとき）／「名前を変える」（設定済みのとき）→ 名前の画面（閉じるとタイトルへ戻る）

### 名前の画面（Web: #account-overlay、Godot: "account"）
- 見出し「プレイヤー名」
- 説明「ランキングに表示する名前です。1〜20文字で、あとから変えられます。ほかの人と同じ名前でもかまいません。」
- 入力欄（初期値は今の名前、placeholder「例：ぴよ太」）。Web は <form> なので Enter でも決定できます。Godot は LineEdit（max_length 20、text_submitted でも決定）です。
- エラー表示（validateName の message。エラーが無いときは出さない）
- ボタン「閉じる」（保存せず戻る）と「決定」（主ボタン）
  - 「決定」は、検証→保存→窓口との同期の順に進みます。
  - 保存したら、タイトルの名前の行とランキング画面の名前の行を更新します。
  - 窓口との同期の流れは server-spec.md の §5.2 にあります。
- 登録済みなら「引き継ぎコード」の欄、いつでも「ほかの端末から引き継ぐ」の欄を出します（server-spec.md の §5.7）。

### ランキング画面（Web: #ranking-overlay、Godot: "ranking"）
- 見出し「ランキング」
- 説明「AIとの対局で勝った記録を、すべての盤面をまとめて比べます。ランキング点は「得点 ×（3,600 − 対局の秒数）× AIの強さ（適当1・弱い1・普通2・強い3）」で、高い順に並びます。60分以上かかった対局は対象外です。」
- 自分の行:
  - 名前ありなら「あなた：{名前}」と小さいボタン「名前を変える」。その下に自己ベストの行（server-spec.md の §5.6）。
  - 名前が無ければ「名前が未登録です。ランキングに参加するには名前を決めてください。」と小さいボタン「名前を決める」（名前の画面を開き、閉じるとランキング画面へ戻る）。
- 一覧: 描画関数は renderRanking(rows, myPlayerId)（Godot: _render_ranking(rows, my_player_id)）です。
  - rows は窓口の上位の表の形 [{rank, playerId, name, title, frame, best}] です。開くたびに窓口から読み込みます（server-spec.md の §5.6）。
  - 1 行に「{rank}位」「{name}」「{formatRankPoints(best)}」の 3 つを並べます。best が無効なら「-」です。
  - playerId が myPlayerId と同じ行は目立たせ、名前の後ろに「（あなた）」を付けます。
  - rows が空なら「まだ記録がありません。」です。
- 名前は必ず文字として入れます（Web は textContent。HTML として解釈しない）。
- ボタン「閉じる」（開いた画面へ戻る）

### 結果画面
- 「ランキング」ボタン（閉じると結果画面へ戻る）。「対局の記録」と同じ扱いです。
- 結果の項目の下に §3 の note を 1 行出します（Web: #result-ranking-note、Godot: Label）。対局の記録（履歴）には入れません（rows に足さない）。「結果を見る」で開き直しても同じ文言が出ます。

### 共通
- 戻り先は画面ごとに別の変数で持ちます（ランキング→名前→閉じる でランキングへ、ランキングを閉じると最初に開いた画面へ）。対局の記録の戻り先（historyReturnScreen / _history_return）と同じ作りです。
- 新しい画面は Web の showScreen / Godot の _show_screen で出します（他の画面と同時に出さない）。
- スマートフォン幅（Web 375px、Godot 390×844 の論理解像度）で横にはみ出さず、ボタンの列も崩れません。

## 9. ファイルの分け方
- Web:
  - `ranking.js`（window.GelpiyoRanking）: §1〜3 の純粋関数と定数。
  - `account.js`（window.GelpiyoAccount）: §4〜7 の純粋関数とアカウントの読み書き。
  - どちらも index.html と tools/load-web-engine.cjs で script.js より前に読み込みます。画面と localStorage の控えのつなぎは script.js です。
- Godot:
  - `godot/game/ranking_score.gd`: §1〜3。
  - `godot/game/account_store.gd`: §4〜6。
  - `godot/game/save_backup.gd`: §7（SaveStore を使う読み書きを含む）。
  - **class_name は付けていません。** 使う側で `const RankingScore = preload("res://game/ranking_score.gd")` のように読みます（エディタのクラス一覧の再生成が要らないため）。画面は main.gd です。
- テストの保存データの退避:
  - Godot は godot/tests/test_storage.gd の FILES に "user://account.json" を入れています。
  - Web の Node テストは自前の localStorage の代用品を使います。
  - ブラウザで確かめるときは、触ったキーを確かめて前の値に戻します。
