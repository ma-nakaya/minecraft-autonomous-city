# v0.163.0 工房の装備づくり

終盤の訓練に備えて、既存の道守りのコートを工房の簡単クラフトにも追加。すでにあるネイティブレシピと完全に同じ材料（木の樹液3、落ち枝4、建材1）を使う。樹液を手に持ち作業台をタップして選択する。材料別の必要数と所持数を表示し、ガルの案内にも操作を追加。

簡単クラフトの取引処理を単一材料から複数材料に一般化した。既存のレシピと保留記録の形式を維持。各材料の必要数を独立に照合し、別材料での代用・少ない消費・二重受領を拒否する。防具の性能や敵の強さは変更しない。

隔離BDSの実プレイ相当試験で7か所の採取地点を自分で歩き、落ち枝8、樹液3を採取。既存の建材レシピを経由し、コートを1個だけ作成。SimPlayerでは画面の選択ができないので、実作業台と距離・所持品を確認した上でフォームの確定処理を試験から実行する。iOS実機の画面は未確認。683テスト・アセット検証合格。

Issue #19/#62関連。敵の訓練と終盤の続きは完了扱いにしない。

BDS: 7 native forage taps, native bench interaction/hit opens=1, craft transaction crafted=2 (beam and coat), no rejected or uncertain results, native useItemInSlot equips real chest item and actual Gal tap records gear=true. Other player unchanged.
