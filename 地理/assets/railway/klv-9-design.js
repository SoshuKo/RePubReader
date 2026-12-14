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
  }
};
if(typeof module!=='undefined')module.exports=KLV9Design;
