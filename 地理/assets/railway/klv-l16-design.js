const KLVL16Design = {
  "schema": 1,
  "type_id": "KLV-L16",
  "name": "KLV-L16形電気・蓄電池併用機関車",
  "manufacturer": "HmKZ",
  "purpose": [
    "車輌搬入出",
    "構内入換",
    "救援",
    "保線列車牽引",
    "軽量貨物列車牽引"
  ],
  "gauge_mm": 1468.5,
  "voltage_v": 1500,
  "axle_arrangement": "Bo-Bo",
  "length_over_couplers_mm": 16000,
  "width_mm": 2800,
  "roof_height_mm": 3900,
  "mass_t": 72,
  "axle_load_t": 18,
  "wheel_diameter_mm": 860,
  "bogie_centres_mm": [
    3200,
    12800
  ],
  "wheelbase_mm": 2400,
  "max_speed_kmh": 80,
  "transfer_limit_kmh": 20,
  "motor_count": 4,
  "motor_kw": 250,
  "wire_continuous_kw": 1000,
  "battery_kwh": 300,
  "battery_usable_fraction": 0.8,
  "battery_continuous_kw": 800,
  "max_tractive_effort_kn": 140,
  "design_adhesion": 0.22,
  "brakes": "回生・電気指令式空気ブレーキ、被牽引車の連続空気ブレーキ制御",
  "couplers": {
    "standard": "自動連結器",
    "metro": "適合する密着連結器用交換アダプター",
    "adapter_rating_kn": 200
  },
  "pantographs": 1,
  "contact_height_range_mm": [
    4500,
    4900
  ],
  "crew": 2,
  "initial_fleet": [
    {
      "id": "L16-01",
      "allocation": "マラゼイ車輌搬入出担当"
    },
    {
      "id": "L16-02",
      "allocation": "イラー・ダレイ車輌搬入出担当"
    }
  ],
  "livery": {
    "body": "#63766c",
    "stripe": "#d4b669",
    "roof": "#929b96"
  },
  "assets": {
    "body": "klv-l16-body.svg",
    "underframe": "klv-l16-underframe.svg",
    "front": "klv-l16-front.svg",
    "roof": "klv-l16-roof.svg"
  },
  "transfer": {
    "id": "M2-X01",
    "name": "車輌搬入出訓練",
    "mode": "選択式・非定期・所定営業ダイヤ不変",
    "metro_unit": "M2-10",
    "locomotive": "L16-01",
    "train_length_m": 136,
    "maximum_mass_t": 360,
    "rolling_resistance_permille": 3,
    "accel_m_s2": 0.15,
    "service_brake_m_s2": 0.3,
    "minimum_continuous_train_brake_kn": 180,
    "window_min": [
      60,
      180
    ],
    "description": "予備編成を受渡線へ移動し連結、牽引出場・推進入場。解放後に西側引上・機回し線・東側引上を経由して反対側に連結、試験後解放し機関車を待機線、予備編成を留置線へ戻す。",
    "completion_min": 168,
    "closure_scenario": {
      "start_min": 90,
      "hold_seconds": 180,
      "completion_min": 171
    },
    "authority_model": "搬入出線と構内進路の排他的予約。発車前の指令閉鎖で停車保持し、解除時に予約し直して後続工程を繰り下げる。"
  },
  "validation": {
    "uphill_force_kn": 113.1543,
    "downhill_brake_conservative_kn": 156.5595,
    "peak_wheel_power_kw": 628.6350000000001,
    "adhesion_limit_kn": 155.3904,
    "train_length_m": 136,
    "scope": "上限質量での静的計算。実車受入時は連続ブレーキ・電力・粘着試験を要求。電池のみの全行程走行は保証しない。"
  },
  "energy": {
    "soc_min": 0.1,
    "soc_max": 0.9,
    "initial_soc": 0.9,
    "traction_efficiency": 0.9,
    "regen_efficiency": 0.65,
    "regen_wheel_limit_kw": 250,
    "regen_force_limit_kn": 80,
    "active_aux_kw": 8,
    "standby_aux_kw": 1,
    "charger": {
      "track": "HV-MZ-R",
      "dc_output_kw": 60,
      "efficiency": 0.92,
      "stationary_only": true,
      "uncoupled_only": true
    },
    "power_policy": "搬入出訓練は蓄電池走行。待機線所定位置で停車・非連結時のみ地上充電設備を使用。",
    "step_s": 1
  }
};
if(typeof module!=='undefined')module.exports=KLVL16Design;
