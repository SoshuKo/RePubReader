const KLV9Design={
  "schema": 1,
  "type_id": "KLV-9",
  "manufacturer": "HmKZ",
  "source": "カラベイ_鉄道・シュメケルペ車輌製造（既存形式・製造者・前面意匠）",
  "new_design_scope": "国内運用の4両基本編成・寸法・側面・屋根・性能・空港急行への配車設定。保有数・全線運用・国際仕様は未確定。",
  "formation": [
    "Mc",
    "M",
    "M",
    "Mc"
  ],
  "cars_per_unit": 4,
  "length_m": 20,
  "width_m": 2.9,
  "roof_m": 4,
  "gauge_mm": 1468.5,
  "voltage_v": 1500,
  "loaded_mass_t": 200,
  "motors": 16,
  "continuous_motor_kw": 450,
  "peak_motor_kw": 600,
  "peak_duration_s": 90,
  "accel_m_s2": 0.9,
  "brake_m_s2": 1,
  "max_speed_kmh": 160,
  "rolling_resistance_permille": 3,
  "max_tractive_force_kn": 235,
  "design_adhesion": 0.22,
  "allocation": [
    "local",
    "semi",
    "rapid",
    "limited",
    "airport"
  ],
  "visual_geometry": {
    "body_end_inset_m": 0.2,
    "cab_transition_m": 1.55,
    "cab_tip_width_ratio": 0.79,
    "cab_tip_roof_drop_m": 0.33,
    "wheel_diameter_mm": 860,
    "bogie_centres_mm": [2900,17100],
    "bogie_wheelbase_mm": 2400,
    "pantograph_contact_height_m": 5.1,
    "source": "既存形式図の外形・車輪配置を基に確定した描画設計。5.1mは局所情景の架線高さ。"
  },
  "livery": {
    "body": "#e8e9e6",
    "front": "#414747",
    "gold": "#c49338",
    "window": "#33555e"
  },
  "corridor": {
    "station_codes": [
      "20",
      "05",
      "22"
    ],
    "minimum_clearance_s": 30,
    "design_speed_kmh": 160,
    "policy": "最大500mの方向別閉塞・番線占有を事前予約。車体長と30秒余裕を含め、区間内の走行・停車時分を維持し運転整理する。",
    "airport_assignment": "国内KLV-9形4両基本編成を配車する新規設定。ビライツァ併結運用と全線運用は別工程。",
    "legacy_bridge_policy": "従来の橋単独検証用に駅間全進路予約モデルを保持。"
  },
  "fleet": {
    "domestic_active": 36,
    "airport_active": 5,
    "domestic_reserve": 4,
    "airport_reserve": 1,
    "total_units": 46,
    "total_cars": 184,
    "cycle_days": 26,
    "minimum_turnaround_s": 900,
    "domestic_vehicles": "HV-01～HV-36、予備KLV9-MD01・HV-R02～04",
    "airport_vehicles": "AL-01～05、予備AL-R01",
    "scope": "GitHub現行国内137本・Á-Lĭnar16本を基にした4両基本編成の所要数。既存の38km運転整理遅延を全行程に加算して運用を計算。全線運転整理・電化条件・国際直通・KMRT分割併結・個別留置線・実出入庫は未照査。",
    "balancing_run": {
      "id": "HV-R01",
      "from": "ヤシャーン",
      "to": "ハヴァレイキ",
      "departure": "00:30",
      "arrival": "03:13:10.909",
      "policy": "毎日1本の非営業回送。夜間保線との調整と全線線形・閉塞検証が必要。"
    },
    "parking_requirements": {
      "11": {
        "night": 2,
        "peak": 2
      },
      "20": {
        "night": 20,
        "peak": 20
      },
      "22": {
        "night": 3,
        "peak": 3
      },
      "29": {
        "night": 11,
        "peak": 11
      },
      "30": {
        "night": 5,
        "peak": 6
      },
      "34": {
        "night": 2,
        "peak": 2
      },
      "D0": {
        "night": 3,
        "peak": 3
      }
    }
  }
};
if(typeof module!=='undefined')module.exports=KLV9Design;
