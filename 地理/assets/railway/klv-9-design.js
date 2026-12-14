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
      "05"
    ],
    "minimum_clearance_s": 30,
    "design_speed_kmh": 160,
    "policy": "方向別駅間全進路を予約。所定順序を維持し、前列車到着後30秒まで後列車を発車させない。区間内の実時刻だけを計算し、全線の遅延伝播とは区別。",
    "airport_assignment": "国内KLV-9形4両基本編成を配車する新規設定。ビライツァ併結運用と全線運用は別工程。"
  }
};
if(typeof module!=='undefined')module.exports=KLV9Design;
