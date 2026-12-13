# 🏁 TABATA GRAND PRIX

ゲーム風のタバタ（HIIT）タイマー。iPhone のホーム画面に追加するとアプリとして使えます。

## ✅ ユーザーがやること（3ステップ）

1. このリポジトリを GitHub に push（ブランチは `main`）
2. GitHub の **Settings → Pages → Source** を **「GitHub Actions」** にする
3. 数分後、`https://ユーザー名.github.io/リポジトリ名/` を iPhone の Safari で開いて「ホーム画面に追加」

以降は `main` に push するだけで自動で公開されます。

---

## 🏃 どんなアプリ？

- 20秒 運動 → 10秒 休憩 × 8セット（合計4分）
- 開始前に3秒カウント、残り3秒で合図音
- 画面スリープ防止対応（対応ブラウザのみ）

## 🎮 操作方法

| ボタン | 動作 |
|---|---|
| ▶ START | スタート / 一時停止 |
| ↺ RESET | 最初に戻す |
| ♪ | ミュート切替 |
| 🔊 スライダー | 音量 |

PC ではスペースキーでもスタート／一時停止できます。

## 📱 iPhone にインストール

1. **Safari** で公開URLを開く（Chrome 等では不可）
2. 下の **共有ボタン**（□に↑）をタップ
3. **「ホーム画面に追加」** →「追加」

ホーム画面のアイコンから全画面で起動します。

## 🔔 マナーモード時の音

- **iOS 17 以上**：マナーモード（消音スイッチON）でも音が鳴ります
- **iOS 16 以下**：鳴らないことがあるので **消音スイッチをOFF** にしてください

音が出ないときは、本体の音量と、アプリ内の ♪（ミュート）・音量スライダーを確認。

## ✈️ オフライン

一度開けば、以降は**電波がなくても動きます**（ジムや屋外でもOK）。

## 🔄 更新したとき

1. `main` に push → 1〜2分で自動公開（Actions タブで進行確認）
2. iPhone ではアプリを**一度閉じて開き直す**と新しい版になります
3. 反映されないときは、アプリを完全に終了（上スワイプ）してもう一度起動。それでもダメならホーム画面のアイコンを削除して追加し直す

## ⚙️ GitHub Pages の設定（詳細）

1. リポジトリの **Settings** → 左メニュー **Pages**
2. **Build and deployment → Source** で **GitHub Actions** を選ぶ
3. `main` に push するか、**Actions** タブ →「Deploy to GitHub Pages」→ **Run workflow**

公開URLは Settings → Pages の上部、または Actions の実行結果に表示されます。

> 補足: `.github/`・`BRIEF.md`・`README.md`・`head-meta.html`・`splash/links.html`・`_test_*` などの作業ファイルは公開されません（`.github/workflows/pages.yml` で除外）。

---

## 🛠️ MUSE工房（おまけ）

Meta の AI「Muse」に作らせた小さなツール（例：MP3→WAV 変換）を、iPhone に無料で追加するためのページ。

- 公開URL: `https://tarofuakasu-beep.github.io/tabata-gp/muse/`
- 使い方: ページ内の「はじめての設定」にある文を Muse に覚えさせる → Muse が出したコードをコピー → 工房で「貼り付けて追加」 → 「📲 ホームに追加」
- ツールはすべて iPhone の Safari 内で動き、ファイルは外部に送られません（ツールは隔離された iframe で実行）。
- ツールのコードは URL（`#t=...`）に圧縮して入っているので、ホーム画面のアイコンだけで動きます。
