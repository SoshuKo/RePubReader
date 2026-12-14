const Metro1Design = {
  "schema": 1,
  "line": {
    "id": "metro1",
    "name": "地下鉄1号線",
    "gauge_mm": 1468.5,
    "track_count": 2,
    "running_side": "left",
    "voltage_v": 1500,
    "length_m": 15000,
    "max_speed_kmh": 80,
    "bridge_speed_kmh": 60,
    "vertical_profile": [
      [
        -1200,
        8
      ],
      [
        0,
        8
      ],
      [
        150,
        8
      ],
      [
        800,
        14
      ],
      [
        2600,
        14
      ],
      [
        3350,
        4
      ],
      [
        4850,
        -18
      ],
      [
        5150,
        -18
      ],
      [
        6850,
        -22
      ],
      [
        7150,
        -22
      ],
      [
        8850,
        -24
      ],
      [
        9150,
        -24
      ],
      [
        10850,
        -17
      ],
      [
        11150,
        -17
      ],
      [
        12850,
        -20
      ],
      [
        13150,
        -20
      ],
      [
        14850,
        -12
      ],
      [
        15000,
        -12
      ],
      [
        16200,
        -12
      ]
    ],
    "vertical_curve_length_m": 100,
    "minimum_horizontal_radius_m": 350,
    "datum": "local design mean sea level; not surveyed elevations",
    "stations": [
      {
        "id": "M1-0",
        "name": "タネイ・トライポート",
        "chainage_m": 0,
        "rail_elevation_m": 8,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 5,
        "platform_type": "elevated two islands and one side platform",
        "screen_doors": true,
        "track_offsets_m": [
          -15.7,
          -6.3,
          -2.1,
          7.3,
          11.5
        ],
        "platform_islands_between_tracks": [
          [
            1,
            2
          ],
          [
            3,
            4
          ]
        ],
        "side_platform_track": 5,
        "platform_width_m": 6.35,
        "station_box_internal_width_m": 39
      },
      {
        "id": "M1-1",
        "name": "ナラター",
        "chainage_m": 5000,
        "rail_elevation_m": -18,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 2,
        "platform_type": "underground side platforms",
        "screen_doors": true,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17
      },
      {
        "id": "M1-2",
        "name": "カラー",
        "chainage_m": 7000,
        "rail_elevation_m": -22,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 2,
        "platform_type": "underground side platforms",
        "screen_doors": true,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17
      },
      {
        "id": "M1-3",
        "name": "アマレイ",
        "chainage_m": 9000,
        "rail_elevation_m": -24,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 2,
        "platform_type": "underground side platforms",
        "screen_doors": true,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17
      },
      {
        "id": "M1-4",
        "name": "サレイ",
        "chainage_m": 11000,
        "rail_elevation_m": -17,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 2,
        "platform_type": "underground side platforms",
        "screen_doors": true,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17
      },
      {
        "id": "M1-5",
        "name": "タネイ・バン・ティラダ",
        "chainage_m": 13000,
        "rail_elevation_m": -20,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 2,
        "platform_type": "underground side platforms",
        "screen_doors": true,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17
      },
      {
        "id": "M1-6",
        "name": "ダレイ",
        "chainage_m": 15000,
        "rail_elevation_m": -12,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_count": 5,
        "platform_type": "underground two islands and one side platform",
        "screen_doors": true,
        "track_offsets_m": [
          -15.7,
          -6.3,
          -2.1,
          7.3,
          11.5
        ],
        "platform_islands_between_tracks": [
          [
            1,
            2
          ],
          [
            3,
            4
          ]
        ],
        "side_platform_track": 5,
        "platform_width_m": 6.35,
        "station_box_internal_width_m": 39
      }
    ],
    "structure": {
      "running_tunnel_internal_width_m": 9,
      "running_tunnel_internal_height_m": 6,
      "overhead_contact_height_m": 4.5,
      "track_spacing_m": 4.2
    },
    "signaling": {
      "system": "automatic block / ATS",
      "block_max_m": 500,
      "minimum_turn_min": 6,
      "terminal_turnout_limit_kmh": 35,
      "arrival_reservation_s": [
        -60,
        -6
      ],
      "departure_reservation_s": [
        -5,
        60
      ],
      "terminal_straight_end_m": 85,
      "terminal_fouling_distance_m": 220
    }
  },
  "bridge": {
    "id": "TP-BR",
    "name": "タネイ連絡鉄道橋",
    "shared_with": "ハヴァレイキ線",
    "tracks": 4,
    "independent_track_pairs": true,
    "metro_chainage_m": [
      800,
      2600
    ],
    "havareiki_chainage_from_triport_m": [
      800,
      2600
    ],
    "length_m": 1800,
    "rail_elevation_m": 14,
    "deck_depth_m": 2.5,
    "design_high_water_m": 2,
    "clearance_at_design_high_water_m": 9.5,
    "deck_width_m": 22,
    "track_offsets_m": [
      -7.3,
      -3.1,
      3.1,
      7.3
    ],
    "structure": "continuous prestressed concrete box girders, 30 x 60m nominal spans",
    "navigation": "small-craft corridor only; major port shipping approach routed outside bridge alignment; no surveyed nautical clearance assumed",
    "airport": "outside runway approach corridor; final obstacle assessment pending",
    "wind": "wind monitoring and independent speed restrictions; shared structure, separate track signaling and power",
    "parallel_metro_chainage_m": [
      0,
      3350
    ],
    "portal_chainage_m": 3950,
    "split": "mainland approach separates toward Narata; no new station at Yila Central",
    "island_station": "metro and mainline separate terminal platforms; common concourse",
    "opening_year": 1984,
    "open_cut_chainage_m": [
      3350,
      3950
    ],
    "mainline": {
      "speed_kmh": 160,
      "vertical_profile": [
        [
          0,
          8
        ],
        [
          150,
          8
        ],
        [
          800,
          14
        ],
        [
          2600,
          14
        ],
        [
          3350,
          4
        ],
        [
          5000,
          4
        ]
      ],
      "separate_power_and_signaling": true,
      "required_minimum_average_kmh": 105,
      "fastest_scheduled_seconds": 171.42857142857142,
      "performance_status": "existing time retained; actual acceleration and braking of high-speed types not yet verified; speed limit is not a proof of running time",
      "track_offsets_m": [
        -7.3,
        -3.1
      ]
    },
    "metro_track_offsets_m": [
      3.1,
      7.3
    ],
    "opening_year_basis": "new design associated with existing 1984 artificial island completion, not source-established bridge date"
  },
  "sites": [
    {
      "id": "TP",
      "name": "トライポート留置所",
      "location": "island terminal outer throat, landward/side extension on reclaimed land",
      "terminal": "M1-0",
      "storage_tracks": 9,
      "inspection_tracks": 1,
      "wash_tracks": 0,
      "track_effective_length_m": 140,
      "headshunt_effective_length_m": 150,
      "lead_length_m": 220,
      "reserve_storage": "TP-S9",
      "yard_speed_kmh": 20,
      "maximum_route_length_m": 1200,
      "track_spacing_m": 6
    },
    {
      "id": "DL",
      "name": "ダレイ車両基地",
      "location": "mainland terminal outer throat",
      "terminal": "M1-6",
      "storage_tracks": 8,
      "inspection_tracks": 2,
      "wash_tracks": 1,
      "track_effective_length_m": 140,
      "headshunt_effective_length_m": 150,
      "lead_length_m": 220,
      "reserve_storage": "DL-S8",
      "yard_speed_kmh": 20,
      "maximum_route_length_m": 1200,
      "track_spacing_m": 6
    }
  ],
  "vehicle": {
    "type_id": "KLV-M2-100",
    "manufacturer": "HmKZ",
    "base_type": "KLV-M2",
    "formation": "Tc-M-M-M-M-Tc",
    "cars_per_unit": 6,
    "unit_count": 17,
    "active": 15,
    "reserve": 2,
    "length_over_couplers_mm": 20000,
    "width_mm": 2900,
    "roof_height_mm": 3950,
    "floor_height_mm": 1100,
    "door_count_per_side": 4,
    "door_clear_width_mm": 1400,
    "max_speed_kmh": 90,
    "accel_kmh_s": 3.6,
    "service_brake_kmh_s": 4,
    "emergency_brake_kmh_s": 5,
    "continuous_kw": 2400,
    "design_loaded_mass_t": 288,
    "capacity_per_unit": 840,
    "seats_per_unit": 252,
    "livery": {
      "body": "#cbd0ce",
      "stripe": "#95539a",
      "window": "#34454b"
    },
    "coastal_protection": "salt-resistant coating, sealed electrical enclosures and wind monitoring",
    "assets": {
      "Tc": {
        "side": "klv-m1-tc-side.svg",
        "roof": "klv-m2-tc-roof.svg",
        "front": "klv-m1-front.svg"
      },
      "M": {
        "side": "klv-m1-m-side.svg",
        "roof": "klv-m2-m-roof.svg"
      }
    },
    "design_year": 1999,
    "delivery_year": 2000,
    "design_note": "KLV-M2 family coastal variant; 1984 opening fleet is outside this 2000 fleet design."
  },
  "transfer_link": {
    "id": "M1-TL",
    "name": "イラー・ダレイ車輌搬入出線",
    "connection": {
      "line": "ハヴァレイキ線",
      "from_station": "05",
      "to_station": "22",
      "segment_length_m": 33000,
      "chainage_from_yila_m": 8000,
      "distance_before_maridia_m": 25000,
      "mainline_reception_track_m": 200,
      "interlocked_crossover": true
    },
    "destination": {
      "site": "DL",
      "connection": "outer yard throat without passenger platforms",
      "reception_tracks": 2,
      "reception_length_m": 180,
      "runaround_length_m": 180,
      "headshunt_length_m": 180
    },
    "length_m": 4200,
    "track_count": 1,
    "gauge_mm": 1468.5,
    "voltage_v": 1500,
    "vertical_profile": [
      [
        0,
        5
      ],
      [
        500,
        5
      ],
      [
        2200,
        -12
      ],
      [
        4200,
        -12
      ]
    ],
    "vertical_curve_length_m": 100,
    "portal_chainage_m": 500,
    "maximum_grade_permille": 10,
    "minimum_radius_m": 250,
    "max_speed_kmh": 40,
    "transfer_speed_kmh": 20,
    "maximum_transfer_train_length_m": 150,
    "maximum_axle_load_t": 20,
    "locomotive_type": "KLV-L16",
    "required_dispatch_approval": true,
    "planned_window_min": [
      60,
      180
    ],
    "non_revenue_only": true,
    "protection": "exclusive direction lock, ATS, mainline and yard interlock, independent power section",
    "datum": "same design sea-level datum; local plan alignment not surveyed"
  },
  "schedule": {
    "source_sha": "5673fc8a1be0b8c5599babdfc7c49a43856c5483",
    "network_sha": "e9ccb2db263d8387755b308666efcebd7198ede0",
    "trips_per_day": 194,
    "minimum_headway_min": 7,
    "one_way_min": 48,
    "units": [
      {
        "id": "M1-01",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-300",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 300,
            "arr": 348,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-363",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 363,
            "arr": 411,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-420",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 420,
            "arr": 468,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-475",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 475,
            "arr": 523,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-532",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 532,
            "arr": 580,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-633",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 633,
            "arr": 681,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-750",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 750,
            "arr": 798,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-858",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 858,
            "arr": 906,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-975",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 975,
            "arr": 1023,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1053",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1053,
            "arr": 1101,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1110",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1110,
            "arr": 1158,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1165",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1165,
            "arr": 1213,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1245",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1245,
            "arr": 1293,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-1353",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1353,
            "arr": 1401,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P4"
            }
          }
        ],
        "ready": 1407
      },
      {
        "id": "M1-02",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-303",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 303,
            "arr": 351,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-360",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 360,
            "arr": 408,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-415",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 415,
            "arr": 463,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-472",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 472,
            "arr": 520,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-528",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 528,
            "arr": 576,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-630",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 630,
            "arr": 678,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-738",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 738,
            "arr": 786,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-855",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 855,
            "arr": 903,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-963",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 963,
            "arr": 1011,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-1050",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1050,
            "arr": 1098,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1105",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1105,
            "arr": 1153,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1162",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1162,
            "arr": 1210,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1233",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1233,
            "arr": 1281,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1350",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1350,
            "arr": 1398,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P1"
            }
          }
        ],
        "ready": 1404
      },
      {
        "id": "M1-03",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-315",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 315,
            "arr": 363,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-370",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 370,
            "arr": 418,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-427",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 427,
            "arr": 475,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-483",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 483,
            "arr": 531,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-540",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 540,
            "arr": 588,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-648",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 648,
            "arr": 696,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P5"
            }
          },
          {
            "id": "metro1-down-765",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 765,
            "arr": 813,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-873",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 873,
            "arr": 921,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P5"
            }
          },
          {
            "id": "metro1-down-990",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 990,
            "arr": 1038,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-1060",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1060,
            "arr": 1108,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-1117",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1117,
            "arr": 1165,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1173",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1173,
            "arr": 1221,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1260",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1260,
            "arr": 1308,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1368",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1368,
            "arr": 1416,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          }
        ],
        "ready": 1422
      },
      {
        "id": "M1-04",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-318",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 318,
            "arr": 366,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-375",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 375,
            "arr": 423,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-430",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 430,
            "arr": 478,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-487",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 487,
            "arr": 535,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-543",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 543,
            "arr": 591,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-660",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 660,
            "arr": 708,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-768",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 768,
            "arr": 816,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-885",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 885,
            "arr": 933,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-993",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 993,
            "arr": 1041,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-1065",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1065,
            "arr": 1113,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1120",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1120,
            "arr": 1168,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1177",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1177,
            "arr": 1225,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1263",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1263,
            "arr": 1311,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1380",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1380,
            "arr": 1428,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P1"
            }
          }
        ],
        "ready": 1434
      },
      {
        "id": "M1-05",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-330",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 330,
            "arr": 378,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-385",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 385,
            "arr": 433,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-442",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 442,
            "arr": 490,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-498",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 498,
            "arr": 546,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-570",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 570,
            "arr": 618,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-678",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 678,
            "arr": 726,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-795",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 795,
            "arr": 843,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-903",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 903,
            "arr": 951,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1020",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1020,
            "arr": 1068,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1075",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1075,
            "arr": 1123,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1132",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1132,
            "arr": 1180,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1188",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1188,
            "arr": 1236,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1290",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1290,
            "arr": 1338,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P3"
            }
          }
        ],
        "ready": 1344
      },
      {
        "id": "M1-06",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-333",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 333,
            "arr": 381,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-390",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 390,
            "arr": 438,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-445",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 445,
            "arr": 493,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-502",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 502,
            "arr": 550,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-573",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 573,
            "arr": 621,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-690",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 690,
            "arr": 738,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-798",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 798,
            "arr": 846,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P5"
            }
          },
          {
            "id": "metro1-down-915",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 915,
            "arr": 963,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-1023",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1023,
            "arr": 1071,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P5"
            }
          },
          {
            "id": "metro1-down-1080",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1080,
            "arr": 1128,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1135",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1135,
            "arr": 1183,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1192",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1192,
            "arr": 1240,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1293",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1293,
            "arr": 1341,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P2"
            }
          }
        ],
        "ready": 1347
      },
      {
        "id": "M1-07",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-345",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 345,
            "arr": 393,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-400",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 400,
            "arr": 448,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-457",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 457,
            "arr": 505,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-513",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 513,
            "arr": 561,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-600",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 600,
            "arr": 648,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-708",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 708,
            "arr": 756,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-825",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 825,
            "arr": 873,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-933",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 933,
            "arr": 981,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1035",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1035,
            "arr": 1083,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1090",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1090,
            "arr": 1138,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1147",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1147,
            "arr": 1195,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1203",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1203,
            "arr": 1251,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1320",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1320,
            "arr": 1368,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P1"
            }
          }
        ],
        "ready": 1374
      },
      {
        "id": "M1-08",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-348",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 348,
            "arr": 396,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-405",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 405,
            "arr": 453,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-460",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 460,
            "arr": 508,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-517",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 517,
            "arr": 565,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-603",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 603,
            "arr": 651,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-720",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 720,
            "arr": 768,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-828",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 828,
            "arr": 876,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-945",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 945,
            "arr": 993,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1038",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1038,
            "arr": 1086,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1095",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1095,
            "arr": 1143,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1150",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1150,
            "arr": 1198,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1215",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1215,
            "arr": 1263,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-1323",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1323,
            "arr": 1371,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P3"
            }
          }
        ],
        "ready": 1377
      },
      {
        "id": "M1-09",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-367",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 367,
            "arr": 415,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-423",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 423,
            "arr": 471,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-480",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 480,
            "arr": 528,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-535",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 535,
            "arr": 583,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-645",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 645,
            "arr": 693,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-753",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 753,
            "arr": 801,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-870",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 870,
            "arr": 918,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-978",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 978,
            "arr": 1026,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1057",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1057,
            "arr": 1105,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1113",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1113,
            "arr": 1161,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1170",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1170,
            "arr": 1218,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-1248",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1248,
            "arr": 1296,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-1365",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1365,
            "arr": 1413,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          }
        ],
        "ready": 1419
      },
      {
        "id": "M1-10",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-378",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 378,
            "arr": 426,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-435",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 435,
            "arr": 483,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-490",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 490,
            "arr": 538,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-555",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 555,
            "arr": 603,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-663",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 663,
            "arr": 711,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-780",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 780,
            "arr": 828,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-888",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 888,
            "arr": 936,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-1005",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1005,
            "arr": 1053,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1068",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1068,
            "arr": 1116,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1125",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1125,
            "arr": 1173,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1180",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1180,
            "arr": 1228,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1275",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1275,
            "arr": 1323,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-1383",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1383,
            "arr": 1431,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P5"
            }
          }
        ],
        "ready": 1437
      },
      {
        "id": "M1-11",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-382",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 382,
            "arr": 430,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-438",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 438,
            "arr": 486,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-495",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 495,
            "arr": 543,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-558",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 558,
            "arr": 606,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-675",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 675,
            "arr": 723,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-783",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 783,
            "arr": 831,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-900",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 900,
            "arr": 948,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1008",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1008,
            "arr": 1056,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1072",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1072,
            "arr": 1120,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1128",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1128,
            "arr": 1176,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1185",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1185,
            "arr": 1233,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-1278",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1278,
            "arr": 1326,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P4"
            }
          }
        ],
        "ready": 1332
      },
      {
        "id": "M1-12",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-393",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 393,
            "arr": 441,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-450",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 450,
            "arr": 498,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-505",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 505,
            "arr": 553,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-585",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 585,
            "arr": 633,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-693",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 693,
            "arr": 741,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-810",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 810,
            "arr": 858,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-918",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 918,
            "arr": 966,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-1027",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1027,
            "arr": 1075,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1083",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1083,
            "arr": 1131,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1140",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1140,
            "arr": 1188,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1195",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1195,
            "arr": 1243,
            "tracks": {
              "arrival": "M1-0-P5",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1305",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1305,
            "arr": 1353,
            "tracks": {
              "departure": "M1-0-P5",
              "arrival": "M1-6-P1"
            }
          }
        ],
        "ready": 1359
      },
      {
        "id": "M1-13",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-397",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 397,
            "arr": 445,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-453",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 453,
            "arr": 501,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-510",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 510,
            "arr": 558,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-588",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 588,
            "arr": 636,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-705",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 705,
            "arr": 753,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-813",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 813,
            "arr": 861,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-930",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 930,
            "arr": 978,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P3"
            }
          },
          {
            "id": "metro1-up-1030",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1030,
            "arr": 1078,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P3"
            }
          },
          {
            "id": "metro1-down-1087",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1087,
            "arr": 1135,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1143",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1143,
            "arr": 1191,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1200",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1200,
            "arr": 1248,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-1308",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1308,
            "arr": 1356,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P5"
            }
          }
        ],
        "ready": 1362
      },
      {
        "id": "M1-14",
        "initial": "M1-6",
        "history": [
          {
            "id": "metro1-up-408",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 408,
            "arr": 456,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-465",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 465,
            "arr": 513,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-520",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 520,
            "arr": 568,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-615",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 615,
            "arr": 663,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-723",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 723,
            "arr": 771,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P5"
            }
          },
          {
            "id": "metro1-down-840",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 840,
            "arr": 888,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P5"
            }
          },
          {
            "id": "metro1-up-948",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 948,
            "arr": 996,
            "tracks": {
              "arrival": "M1-0-P4",
              "departure": "M1-6-P5"
            }
          },
          {
            "id": "metro1-down-1042",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1042,
            "arr": 1090,
            "tracks": {
              "departure": "M1-0-P4",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1098",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1098,
            "arr": 1146,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1155",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1155,
            "arr": 1203,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1218",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1218,
            "arr": 1266,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-1335",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1335,
            "arr": 1383,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P1"
            }
          }
        ],
        "ready": 1389
      },
      {
        "id": "M1-15",
        "initial": "M1-0",
        "history": [
          {
            "id": "metro1-down-412",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 412,
            "arr": 460,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-468",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 468,
            "arr": 516,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P1"
            }
          },
          {
            "id": "metro1-down-525",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 525,
            "arr": 573,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-618",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 618,
            "arr": 666,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-735",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 735,
            "arr": 783,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-843",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 843,
            "arr": 891,
            "tracks": {
              "arrival": "M1-0-P3",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-960",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 960,
            "arr": 1008,
            "tracks": {
              "departure": "M1-0-P3",
              "arrival": "M1-6-P4"
            }
          },
          {
            "id": "metro1-up-1045",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1045,
            "arr": 1093,
            "tracks": {
              "arrival": "M1-0-P2",
              "departure": "M1-6-P4"
            }
          },
          {
            "id": "metro1-down-1102",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1102,
            "arr": 1150,
            "tracks": {
              "departure": "M1-0-P2",
              "arrival": "M1-6-P2"
            }
          },
          {
            "id": "metro1-up-1158",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1158,
            "arr": 1206,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P2"
            }
          },
          {
            "id": "metro1-down-1230",
            "from": "M1-0",
            "to": "M1-6",
            "dep": 1230,
            "arr": 1278,
            "tracks": {
              "departure": "M1-0-P1",
              "arrival": "M1-6-P1"
            }
          },
          {
            "id": "metro1-up-1338",
            "from": "M1-6",
            "to": "M1-0",
            "dep": 1338,
            "arr": 1386,
            "tracks": {
              "arrival": "M1-0-P1",
              "departure": "M1-6-P1"
            }
          }
        ],
        "ready": 1392
      }
    ],
    "visits": [
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 297,
        "end": 300,
        "kind": "first",
        "departure": "metro1-down-300",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 348,
        "end": 363,
        "kind": "turn",
        "arrival": "metro1-down-300",
        "departure": "metro1-up-363",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 411,
        "end": 420,
        "kind": "turn",
        "arrival": "metro1-up-363",
        "departure": "metro1-down-420",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 468,
        "end": 475,
        "kind": "turn",
        "arrival": "metro1-down-420",
        "departure": "metro1-up-475",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 523,
        "end": 532,
        "kind": "turn",
        "arrival": "metro1-up-475",
        "departure": "metro1-down-532",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 580,
        "end": 633,
        "kind": "turn",
        "arrival": "metro1-down-532",
        "departure": "metro1-up-633",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 681,
        "end": 750,
        "kind": "turn",
        "arrival": "metro1-up-633",
        "departure": "metro1-down-750",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 798,
        "end": 858,
        "kind": "turn",
        "arrival": "metro1-down-750",
        "departure": "metro1-up-858",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 906,
        "end": 975,
        "kind": "turn",
        "arrival": "metro1-up-858",
        "departure": "metro1-down-975",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 1023,
        "end": 1053,
        "kind": "turn",
        "arrival": "metro1-down-975",
        "departure": "metro1-up-1053",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 1101,
        "end": 1110,
        "kind": "turn",
        "arrival": "metro1-up-1053",
        "departure": "metro1-down-1110",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 1158,
        "end": 1165,
        "kind": "turn",
        "arrival": "metro1-down-1110",
        "departure": "metro1-up-1165",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 1213,
        "end": 1245,
        "kind": "turn",
        "arrival": "metro1-up-1165",
        "departure": "metro1-down-1245",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-6",
        "start": 1293,
        "end": 1353,
        "kind": "turn",
        "arrival": "metro1-down-1245",
        "departure": "metro1-up-1353",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-01",
        "terminal": "M1-0",
        "start": 1401,
        "end": 1404,
        "kind": "last",
        "arrival": "metro1-up-1353",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 300,
        "end": 303,
        "kind": "first",
        "departure": "metro1-up-303",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 351,
        "end": 360,
        "kind": "turn",
        "arrival": "metro1-up-303",
        "departure": "metro1-down-360",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 408,
        "end": 415,
        "kind": "turn",
        "arrival": "metro1-down-360",
        "departure": "metro1-up-415",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 463,
        "end": 472,
        "kind": "turn",
        "arrival": "metro1-up-415",
        "departure": "metro1-down-472",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 520,
        "end": 528,
        "kind": "turn",
        "arrival": "metro1-down-472",
        "departure": "metro1-up-528",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 576,
        "end": 630,
        "kind": "turn",
        "arrival": "metro1-up-528",
        "departure": "metro1-down-630",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 678,
        "end": 738,
        "kind": "turn",
        "arrival": "metro1-down-630",
        "departure": "metro1-up-738",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 786,
        "end": 855,
        "kind": "turn",
        "arrival": "metro1-up-738",
        "departure": "metro1-down-855",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 903,
        "end": 963,
        "kind": "turn",
        "arrival": "metro1-down-855",
        "departure": "metro1-up-963",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 1011,
        "end": 1050,
        "kind": "turn",
        "arrival": "metro1-up-963",
        "departure": "metro1-down-1050",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 1098,
        "end": 1105,
        "kind": "turn",
        "arrival": "metro1-down-1050",
        "departure": "metro1-up-1105",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 1153,
        "end": 1162,
        "kind": "turn",
        "arrival": "metro1-up-1105",
        "departure": "metro1-down-1162",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 1210,
        "end": 1233,
        "kind": "turn",
        "arrival": "metro1-down-1162",
        "departure": "metro1-up-1233",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-0",
        "start": 1281,
        "end": 1350,
        "kind": "turn",
        "arrival": "metro1-up-1233",
        "departure": "metro1-down-1350",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-02",
        "terminal": "M1-6",
        "start": 1398,
        "end": 1401,
        "kind": "last",
        "arrival": "metro1-down-1350",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 312,
        "end": 315,
        "kind": "first",
        "departure": "metro1-down-315",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 363,
        "end": 370,
        "kind": "turn",
        "arrival": "metro1-down-315",
        "departure": "metro1-up-370",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 418,
        "end": 427,
        "kind": "turn",
        "arrival": "metro1-up-370",
        "departure": "metro1-down-427",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 475,
        "end": 483,
        "kind": "turn",
        "arrival": "metro1-down-427",
        "departure": "metro1-up-483",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 531,
        "end": 540,
        "kind": "turn",
        "arrival": "metro1-up-483",
        "departure": "metro1-down-540",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 588,
        "end": 648,
        "kind": "turn",
        "arrival": "metro1-down-540",
        "departure": "metro1-up-648",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 696,
        "end": 765,
        "kind": "turn",
        "arrival": "metro1-up-648",
        "departure": "metro1-down-765",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 813,
        "end": 873,
        "kind": "turn",
        "arrival": "metro1-down-765",
        "departure": "metro1-up-873",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 921,
        "end": 990,
        "kind": "turn",
        "arrival": "metro1-up-873",
        "departure": "metro1-down-990",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 1038,
        "end": 1060,
        "kind": "turn",
        "arrival": "metro1-down-990",
        "departure": "metro1-up-1060",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 1108,
        "end": 1117,
        "kind": "turn",
        "arrival": "metro1-up-1060",
        "departure": "metro1-down-1117",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 1165,
        "end": 1173,
        "kind": "turn",
        "arrival": "metro1-down-1117",
        "departure": "metro1-up-1173",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 1221,
        "end": 1260,
        "kind": "turn",
        "arrival": "metro1-up-1173",
        "departure": "metro1-down-1260",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-6",
        "start": 1308,
        "end": 1368,
        "kind": "turn",
        "arrival": "metro1-down-1260",
        "departure": "metro1-up-1368",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-03",
        "terminal": "M1-0",
        "start": 1416,
        "end": 1419,
        "kind": "last",
        "arrival": "metro1-up-1368",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 315,
        "end": 318,
        "kind": "first",
        "departure": "metro1-up-318",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 366,
        "end": 375,
        "kind": "turn",
        "arrival": "metro1-up-318",
        "departure": "metro1-down-375",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 423,
        "end": 430,
        "kind": "turn",
        "arrival": "metro1-down-375",
        "departure": "metro1-up-430",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 478,
        "end": 487,
        "kind": "turn",
        "arrival": "metro1-up-430",
        "departure": "metro1-down-487",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 535,
        "end": 543,
        "kind": "turn",
        "arrival": "metro1-down-487",
        "departure": "metro1-up-543",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 591,
        "end": 660,
        "kind": "turn",
        "arrival": "metro1-up-543",
        "departure": "metro1-down-660",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 708,
        "end": 768,
        "kind": "turn",
        "arrival": "metro1-down-660",
        "departure": "metro1-up-768",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 816,
        "end": 885,
        "kind": "turn",
        "arrival": "metro1-up-768",
        "departure": "metro1-down-885",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 933,
        "end": 993,
        "kind": "turn",
        "arrival": "metro1-down-885",
        "departure": "metro1-up-993",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 1041,
        "end": 1065,
        "kind": "turn",
        "arrival": "metro1-up-993",
        "departure": "metro1-down-1065",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 1113,
        "end": 1120,
        "kind": "turn",
        "arrival": "metro1-down-1065",
        "departure": "metro1-up-1120",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 1168,
        "end": 1177,
        "kind": "turn",
        "arrival": "metro1-up-1120",
        "departure": "metro1-down-1177",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 1225,
        "end": 1263,
        "kind": "turn",
        "arrival": "metro1-down-1177",
        "departure": "metro1-up-1263",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-0",
        "start": 1311,
        "end": 1380,
        "kind": "turn",
        "arrival": "metro1-up-1263",
        "departure": "metro1-down-1380",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-04",
        "terminal": "M1-6",
        "start": 1428,
        "end": 1431,
        "kind": "last",
        "arrival": "metro1-down-1380",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 327,
        "end": 330,
        "kind": "first",
        "departure": "metro1-down-330",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 378,
        "end": 385,
        "kind": "turn",
        "arrival": "metro1-down-330",
        "departure": "metro1-up-385",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 433,
        "end": 442,
        "kind": "turn",
        "arrival": "metro1-up-385",
        "departure": "metro1-down-442",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 490,
        "end": 498,
        "kind": "turn",
        "arrival": "metro1-down-442",
        "departure": "metro1-up-498",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 546,
        "end": 570,
        "kind": "turn",
        "arrival": "metro1-up-498",
        "departure": "metro1-down-570",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 618,
        "end": 678,
        "kind": "turn",
        "arrival": "metro1-down-570",
        "departure": "metro1-up-678",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 726,
        "end": 795,
        "kind": "turn",
        "arrival": "metro1-up-678",
        "departure": "metro1-down-795",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 843,
        "end": 903,
        "kind": "turn",
        "arrival": "metro1-down-795",
        "departure": "metro1-up-903",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 951,
        "end": 1020,
        "kind": "turn",
        "arrival": "metro1-up-903",
        "departure": "metro1-down-1020",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 1068,
        "end": 1075,
        "kind": "turn",
        "arrival": "metro1-down-1020",
        "departure": "metro1-up-1075",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 1123,
        "end": 1132,
        "kind": "turn",
        "arrival": "metro1-up-1075",
        "departure": "metro1-down-1132",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 1180,
        "end": 1188,
        "kind": "turn",
        "arrival": "metro1-down-1132",
        "departure": "metro1-up-1188",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-0",
        "start": 1236,
        "end": 1290,
        "kind": "turn",
        "arrival": "metro1-up-1188",
        "departure": "metro1-down-1290",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-05",
        "terminal": "M1-6",
        "start": 1338,
        "end": 1341,
        "kind": "last",
        "arrival": "metro1-down-1290",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 330,
        "end": 333,
        "kind": "first",
        "departure": "metro1-up-333",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 381,
        "end": 390,
        "kind": "turn",
        "arrival": "metro1-up-333",
        "departure": "metro1-down-390",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 438,
        "end": 445,
        "kind": "turn",
        "arrival": "metro1-down-390",
        "departure": "metro1-up-445",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 493,
        "end": 502,
        "kind": "turn",
        "arrival": "metro1-up-445",
        "departure": "metro1-down-502",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 550,
        "end": 573,
        "kind": "turn",
        "arrival": "metro1-down-502",
        "departure": "metro1-up-573",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 621,
        "end": 690,
        "kind": "turn",
        "arrival": "metro1-up-573",
        "departure": "metro1-down-690",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 738,
        "end": 798,
        "kind": "turn",
        "arrival": "metro1-down-690",
        "departure": "metro1-up-798",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 846,
        "end": 915,
        "kind": "turn",
        "arrival": "metro1-up-798",
        "departure": "metro1-down-915",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 963,
        "end": 1023,
        "kind": "turn",
        "arrival": "metro1-down-915",
        "departure": "metro1-up-1023",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 1071,
        "end": 1080,
        "kind": "turn",
        "arrival": "metro1-up-1023",
        "departure": "metro1-down-1080",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 1128,
        "end": 1135,
        "kind": "turn",
        "arrival": "metro1-down-1080",
        "departure": "metro1-up-1135",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 1183,
        "end": 1192,
        "kind": "turn",
        "arrival": "metro1-up-1135",
        "departure": "metro1-down-1192",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-6",
        "start": 1240,
        "end": 1293,
        "kind": "turn",
        "arrival": "metro1-down-1192",
        "departure": "metro1-up-1293",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-06",
        "terminal": "M1-0",
        "start": 1341,
        "end": 1344,
        "kind": "last",
        "arrival": "metro1-up-1293",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 342,
        "end": 345,
        "kind": "first",
        "departure": "metro1-down-345",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 393,
        "end": 400,
        "kind": "turn",
        "arrival": "metro1-down-345",
        "departure": "metro1-up-400",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 448,
        "end": 457,
        "kind": "turn",
        "arrival": "metro1-up-400",
        "departure": "metro1-down-457",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 505,
        "end": 513,
        "kind": "turn",
        "arrival": "metro1-down-457",
        "departure": "metro1-up-513",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 561,
        "end": 600,
        "kind": "turn",
        "arrival": "metro1-up-513",
        "departure": "metro1-down-600",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 648,
        "end": 708,
        "kind": "turn",
        "arrival": "metro1-down-600",
        "departure": "metro1-up-708",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 756,
        "end": 825,
        "kind": "turn",
        "arrival": "metro1-up-708",
        "departure": "metro1-down-825",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 873,
        "end": 933,
        "kind": "turn",
        "arrival": "metro1-down-825",
        "departure": "metro1-up-933",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 981,
        "end": 1035,
        "kind": "turn",
        "arrival": "metro1-up-933",
        "departure": "metro1-down-1035",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 1083,
        "end": 1090,
        "kind": "turn",
        "arrival": "metro1-down-1035",
        "departure": "metro1-up-1090",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 1138,
        "end": 1147,
        "kind": "turn",
        "arrival": "metro1-up-1090",
        "departure": "metro1-down-1147",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 1195,
        "end": 1203,
        "kind": "turn",
        "arrival": "metro1-down-1147",
        "departure": "metro1-up-1203",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-0",
        "start": 1251,
        "end": 1320,
        "kind": "turn",
        "arrival": "metro1-up-1203",
        "departure": "metro1-down-1320",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-07",
        "terminal": "M1-6",
        "start": 1368,
        "end": 1371,
        "kind": "last",
        "arrival": "metro1-down-1320",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 345,
        "end": 348,
        "kind": "first",
        "departure": "metro1-up-348",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 396,
        "end": 405,
        "kind": "turn",
        "arrival": "metro1-up-348",
        "departure": "metro1-down-405",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 453,
        "end": 460,
        "kind": "turn",
        "arrival": "metro1-down-405",
        "departure": "metro1-up-460",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 508,
        "end": 517,
        "kind": "turn",
        "arrival": "metro1-up-460",
        "departure": "metro1-down-517",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 565,
        "end": 603,
        "kind": "turn",
        "arrival": "metro1-down-517",
        "departure": "metro1-up-603",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 651,
        "end": 720,
        "kind": "turn",
        "arrival": "metro1-up-603",
        "departure": "metro1-down-720",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 768,
        "end": 828,
        "kind": "turn",
        "arrival": "metro1-down-720",
        "departure": "metro1-up-828",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 876,
        "end": 945,
        "kind": "turn",
        "arrival": "metro1-up-828",
        "departure": "metro1-down-945",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 993,
        "end": 1038,
        "kind": "turn",
        "arrival": "metro1-down-945",
        "departure": "metro1-up-1038",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 1086,
        "end": 1095,
        "kind": "turn",
        "arrival": "metro1-up-1038",
        "departure": "metro1-down-1095",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 1143,
        "end": 1150,
        "kind": "turn",
        "arrival": "metro1-down-1095",
        "departure": "metro1-up-1150",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 1198,
        "end": 1215,
        "kind": "turn",
        "arrival": "metro1-up-1150",
        "departure": "metro1-down-1215",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-6",
        "start": 1263,
        "end": 1323,
        "kind": "turn",
        "arrival": "metro1-down-1215",
        "departure": "metro1-up-1323",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-08",
        "terminal": "M1-0",
        "start": 1371,
        "end": 1374,
        "kind": "last",
        "arrival": "metro1-up-1323",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 364,
        "end": 367,
        "kind": "first",
        "departure": "metro1-down-367",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 415,
        "end": 423,
        "kind": "turn",
        "arrival": "metro1-down-367",
        "departure": "metro1-up-423",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 471,
        "end": 480,
        "kind": "turn",
        "arrival": "metro1-up-423",
        "departure": "metro1-down-480",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 528,
        "end": 535,
        "kind": "turn",
        "arrival": "metro1-down-480",
        "departure": "metro1-up-535",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 583,
        "end": 645,
        "kind": "turn",
        "arrival": "metro1-up-535",
        "departure": "metro1-down-645",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 693,
        "end": 753,
        "kind": "turn",
        "arrival": "metro1-down-645",
        "departure": "metro1-up-753",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 801,
        "end": 870,
        "kind": "turn",
        "arrival": "metro1-up-753",
        "departure": "metro1-down-870",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 918,
        "end": 978,
        "kind": "turn",
        "arrival": "metro1-down-870",
        "departure": "metro1-up-978",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 1026,
        "end": 1057,
        "kind": "turn",
        "arrival": "metro1-up-978",
        "departure": "metro1-down-1057",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 1105,
        "end": 1113,
        "kind": "turn",
        "arrival": "metro1-down-1057",
        "departure": "metro1-up-1113",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 1161,
        "end": 1170,
        "kind": "turn",
        "arrival": "metro1-up-1113",
        "departure": "metro1-down-1170",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 1218,
        "end": 1248,
        "kind": "turn",
        "arrival": "metro1-down-1170",
        "departure": "metro1-up-1248",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-0",
        "start": 1296,
        "end": 1365,
        "kind": "turn",
        "arrival": "metro1-up-1248",
        "departure": "metro1-down-1365",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-09",
        "terminal": "M1-6",
        "start": 1413,
        "end": 1416,
        "kind": "last",
        "arrival": "metro1-down-1365",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 375,
        "end": 378,
        "kind": "first",
        "departure": "metro1-up-378",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 426,
        "end": 435,
        "kind": "turn",
        "arrival": "metro1-up-378",
        "departure": "metro1-down-435",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 483,
        "end": 490,
        "kind": "turn",
        "arrival": "metro1-down-435",
        "departure": "metro1-up-490",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 538,
        "end": 555,
        "kind": "turn",
        "arrival": "metro1-up-490",
        "departure": "metro1-down-555",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 603,
        "end": 663,
        "kind": "turn",
        "arrival": "metro1-down-555",
        "departure": "metro1-up-663",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 711,
        "end": 780,
        "kind": "turn",
        "arrival": "metro1-up-663",
        "departure": "metro1-down-780",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 828,
        "end": 888,
        "kind": "turn",
        "arrival": "metro1-down-780",
        "departure": "metro1-up-888",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 936,
        "end": 1005,
        "kind": "turn",
        "arrival": "metro1-up-888",
        "departure": "metro1-down-1005",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 1053,
        "end": 1068,
        "kind": "turn",
        "arrival": "metro1-down-1005",
        "departure": "metro1-up-1068",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 1116,
        "end": 1125,
        "kind": "turn",
        "arrival": "metro1-up-1068",
        "departure": "metro1-down-1125",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 1173,
        "end": 1180,
        "kind": "turn",
        "arrival": "metro1-down-1125",
        "departure": "metro1-up-1180",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 1228,
        "end": 1275,
        "kind": "turn",
        "arrival": "metro1-up-1180",
        "departure": "metro1-down-1275",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-6",
        "start": 1323,
        "end": 1383,
        "kind": "turn",
        "arrival": "metro1-down-1275",
        "departure": "metro1-up-1383",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-10",
        "terminal": "M1-0",
        "start": 1431,
        "end": 1434,
        "kind": "last",
        "arrival": "metro1-up-1383",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 379,
        "end": 382,
        "kind": "first",
        "departure": "metro1-down-382",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-6",
        "start": 430,
        "end": 438,
        "kind": "turn",
        "arrival": "metro1-down-382",
        "departure": "metro1-up-438",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 486,
        "end": 495,
        "kind": "turn",
        "arrival": "metro1-up-438",
        "departure": "metro1-down-495",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-6",
        "start": 543,
        "end": 558,
        "kind": "turn",
        "arrival": "metro1-down-495",
        "departure": "metro1-up-558",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 606,
        "end": 675,
        "kind": "turn",
        "arrival": "metro1-up-558",
        "departure": "metro1-down-675",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-6",
        "start": 723,
        "end": 783,
        "kind": "turn",
        "arrival": "metro1-down-675",
        "departure": "metro1-up-783",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 831,
        "end": 900,
        "kind": "turn",
        "arrival": "metro1-up-783",
        "departure": "metro1-down-900",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-6",
        "start": 948,
        "end": 1008,
        "kind": "turn",
        "arrival": "metro1-down-900",
        "departure": "metro1-up-1008",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 1056,
        "end": 1072,
        "kind": "turn",
        "arrival": "metro1-up-1008",
        "departure": "metro1-down-1072",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-6",
        "start": 1120,
        "end": 1128,
        "kind": "turn",
        "arrival": "metro1-down-1072",
        "departure": "metro1-up-1128",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 1176,
        "end": 1185,
        "kind": "turn",
        "arrival": "metro1-up-1128",
        "departure": "metro1-down-1185",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-6",
        "start": 1233,
        "end": 1278,
        "kind": "turn",
        "arrival": "metro1-down-1185",
        "departure": "metro1-up-1278",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-11",
        "terminal": "M1-0",
        "start": 1326,
        "end": 1329,
        "kind": "last",
        "arrival": "metro1-up-1278",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 390,
        "end": 393,
        "kind": "first",
        "departure": "metro1-up-393",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-0",
        "start": 441,
        "end": 450,
        "kind": "turn",
        "arrival": "metro1-up-393",
        "departure": "metro1-down-450",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 498,
        "end": 505,
        "kind": "turn",
        "arrival": "metro1-down-450",
        "departure": "metro1-up-505",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-0",
        "start": 553,
        "end": 585,
        "kind": "turn",
        "arrival": "metro1-up-505",
        "departure": "metro1-down-585",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 633,
        "end": 693,
        "kind": "turn",
        "arrival": "metro1-down-585",
        "departure": "metro1-up-693",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-0",
        "start": 741,
        "end": 810,
        "kind": "turn",
        "arrival": "metro1-up-693",
        "departure": "metro1-down-810",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 858,
        "end": 918,
        "kind": "turn",
        "arrival": "metro1-down-810",
        "departure": "metro1-up-918",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-0",
        "start": 966,
        "end": 1027,
        "kind": "turn",
        "arrival": "metro1-up-918",
        "departure": "metro1-down-1027",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 1075,
        "end": 1083,
        "kind": "turn",
        "arrival": "metro1-down-1027",
        "departure": "metro1-up-1083",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-0",
        "start": 1131,
        "end": 1140,
        "kind": "turn",
        "arrival": "metro1-up-1083",
        "departure": "metro1-down-1140",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 1188,
        "end": 1195,
        "kind": "turn",
        "arrival": "metro1-down-1140",
        "departure": "metro1-up-1195",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-0",
        "start": 1243,
        "end": 1305,
        "kind": "turn",
        "arrival": "metro1-up-1195",
        "departure": "metro1-down-1305",
        "track": "M1-0-P5"
      },
      {
        "unit": "M1-12",
        "terminal": "M1-6",
        "start": 1353,
        "end": 1356,
        "kind": "last",
        "arrival": "metro1-down-1305",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 394,
        "end": 397,
        "kind": "first",
        "departure": "metro1-down-397",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-6",
        "start": 445,
        "end": 453,
        "kind": "turn",
        "arrival": "metro1-down-397",
        "departure": "metro1-up-453",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 501,
        "end": 510,
        "kind": "turn",
        "arrival": "metro1-up-453",
        "departure": "metro1-down-510",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-6",
        "start": 558,
        "end": 588,
        "kind": "turn",
        "arrival": "metro1-down-510",
        "departure": "metro1-up-588",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 636,
        "end": 705,
        "kind": "turn",
        "arrival": "metro1-up-588",
        "departure": "metro1-down-705",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-6",
        "start": 753,
        "end": 813,
        "kind": "turn",
        "arrival": "metro1-down-705",
        "departure": "metro1-up-813",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 861,
        "end": 930,
        "kind": "turn",
        "arrival": "metro1-up-813",
        "departure": "metro1-down-930",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-6",
        "start": 978,
        "end": 1030,
        "kind": "turn",
        "arrival": "metro1-down-930",
        "departure": "metro1-up-1030",
        "track": "M1-6-P3"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 1078,
        "end": 1087,
        "kind": "turn",
        "arrival": "metro1-up-1030",
        "departure": "metro1-down-1087",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-6",
        "start": 1135,
        "end": 1143,
        "kind": "turn",
        "arrival": "metro1-down-1087",
        "departure": "metro1-up-1143",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 1191,
        "end": 1200,
        "kind": "turn",
        "arrival": "metro1-up-1143",
        "departure": "metro1-down-1200",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-6",
        "start": 1248,
        "end": 1308,
        "kind": "turn",
        "arrival": "metro1-down-1200",
        "departure": "metro1-up-1308",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-13",
        "terminal": "M1-0",
        "start": 1356,
        "end": 1359,
        "kind": "last",
        "arrival": "metro1-up-1308",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 405,
        "end": 408,
        "kind": "first",
        "departure": "metro1-up-408",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-0",
        "start": 456,
        "end": 465,
        "kind": "turn",
        "arrival": "metro1-up-408",
        "departure": "metro1-down-465",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 513,
        "end": 520,
        "kind": "turn",
        "arrival": "metro1-down-465",
        "departure": "metro1-up-520",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-0",
        "start": 568,
        "end": 615,
        "kind": "turn",
        "arrival": "metro1-up-520",
        "departure": "metro1-down-615",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 663,
        "end": 723,
        "kind": "turn",
        "arrival": "metro1-down-615",
        "departure": "metro1-up-723",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-0",
        "start": 771,
        "end": 840,
        "kind": "turn",
        "arrival": "metro1-up-723",
        "departure": "metro1-down-840",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 888,
        "end": 948,
        "kind": "turn",
        "arrival": "metro1-down-840",
        "departure": "metro1-up-948",
        "track": "M1-6-P5"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-0",
        "start": 996,
        "end": 1042,
        "kind": "turn",
        "arrival": "metro1-up-948",
        "departure": "metro1-down-1042",
        "track": "M1-0-P4"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 1090,
        "end": 1098,
        "kind": "turn",
        "arrival": "metro1-down-1042",
        "departure": "metro1-up-1098",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-0",
        "start": 1146,
        "end": 1155,
        "kind": "turn",
        "arrival": "metro1-up-1098",
        "departure": "metro1-down-1155",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 1203,
        "end": 1218,
        "kind": "turn",
        "arrival": "metro1-down-1155",
        "departure": "metro1-up-1218",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-0",
        "start": 1266,
        "end": 1335,
        "kind": "turn",
        "arrival": "metro1-up-1218",
        "departure": "metro1-down-1335",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-14",
        "terminal": "M1-6",
        "start": 1383,
        "end": 1386,
        "kind": "last",
        "arrival": "metro1-down-1335",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 409,
        "end": 412,
        "kind": "first",
        "departure": "metro1-down-412",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-6",
        "start": 460,
        "end": 468,
        "kind": "turn",
        "arrival": "metro1-down-412",
        "departure": "metro1-up-468",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 516,
        "end": 525,
        "kind": "turn",
        "arrival": "metro1-up-468",
        "departure": "metro1-down-525",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-6",
        "start": 573,
        "end": 618,
        "kind": "turn",
        "arrival": "metro1-down-525",
        "departure": "metro1-up-618",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 666,
        "end": 735,
        "kind": "turn",
        "arrival": "metro1-up-618",
        "departure": "metro1-down-735",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-6",
        "start": 783,
        "end": 843,
        "kind": "turn",
        "arrival": "metro1-down-735",
        "departure": "metro1-up-843",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 891,
        "end": 960,
        "kind": "turn",
        "arrival": "metro1-up-843",
        "departure": "metro1-down-960",
        "track": "M1-0-P3"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-6",
        "start": 1008,
        "end": 1045,
        "kind": "turn",
        "arrival": "metro1-down-960",
        "departure": "metro1-up-1045",
        "track": "M1-6-P4"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 1093,
        "end": 1102,
        "kind": "turn",
        "arrival": "metro1-up-1045",
        "departure": "metro1-down-1102",
        "track": "M1-0-P2"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-6",
        "start": 1150,
        "end": 1158,
        "kind": "turn",
        "arrival": "metro1-down-1102",
        "departure": "metro1-up-1158",
        "track": "M1-6-P2"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 1206,
        "end": 1230,
        "kind": "turn",
        "arrival": "metro1-up-1158",
        "departure": "metro1-down-1230",
        "track": "M1-0-P1"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-6",
        "start": 1278,
        "end": 1338,
        "kind": "turn",
        "arrival": "metro1-down-1230",
        "departure": "metro1-up-1338",
        "track": "M1-6-P1"
      },
      {
        "unit": "M1-15",
        "terminal": "M1-0",
        "start": 1386,
        "end": 1389,
        "kind": "last",
        "arrival": "metro1-up-1338",
        "track": "M1-0-P1"
      }
    ],
    "moves": [
      {
        "unit": "M1-01",
        "site": "TP",
        "start": 292,
        "end": 297,
        "from": "TP-S1",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-02",
        "site": "DL",
        "start": 295,
        "end": 300,
        "from": "DL-S1",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-03",
        "site": "TP",
        "start": 307,
        "end": 312,
        "from": "TP-S2",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-04",
        "site": "DL",
        "start": 310,
        "end": 315,
        "from": "DL-S2",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-05",
        "site": "TP",
        "start": 322,
        "end": 327,
        "from": "TP-S3",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-06",
        "site": "DL",
        "start": 325,
        "end": 330,
        "from": "DL-S3",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-07",
        "site": "TP",
        "start": 337,
        "end": 342,
        "from": "TP-S4",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-08",
        "site": "DL",
        "start": 340,
        "end": 345,
        "from": "DL-S4",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-09",
        "site": "TP",
        "start": 359,
        "end": 364,
        "from": "TP-S5",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-10",
        "site": "DL",
        "start": 370,
        "end": 375,
        "from": "DL-S5",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-11",
        "site": "TP",
        "start": 374,
        "end": 379,
        "from": "TP-S6",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-12",
        "site": "DL",
        "start": 385,
        "end": 390,
        "from": "DL-S6",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-13",
        "site": "TP",
        "start": 389,
        "end": 394,
        "from": "TP-S7",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-14",
        "site": "DL",
        "start": 400,
        "end": 405,
        "from": "DL-S7",
        "to": "M1-6-P1"
      },
      {
        "unit": "M1-15",
        "site": "TP",
        "start": 404,
        "end": 409,
        "from": "TP-S8",
        "to": "M1-0-P1"
      },
      {
        "unit": "M1-11",
        "site": "TP",
        "start": 1329,
        "end": 1334,
        "from": "M1-0-P3",
        "to": "TP-S1"
      },
      {
        "unit": "M1-05",
        "site": "DL",
        "start": 1341,
        "end": 1346,
        "from": "M1-6-P3",
        "to": "DL-S1"
      },
      {
        "unit": "M1-06",
        "site": "TP",
        "start": 1344,
        "end": 1349,
        "from": "M1-0-P2",
        "to": "TP-S2"
      },
      {
        "unit": "M1-12",
        "site": "DL",
        "start": 1356,
        "end": 1361,
        "from": "M1-6-P1",
        "to": "DL-S2"
      },
      {
        "unit": "M1-13",
        "site": "TP",
        "start": 1359,
        "end": 1364,
        "from": "M1-0-P2",
        "to": "TP-S3"
      },
      {
        "unit": "M1-07",
        "site": "DL",
        "start": 1371,
        "end": 1376,
        "from": "M1-6-P1",
        "to": "DL-S3"
      },
      {
        "unit": "M1-08",
        "site": "TP",
        "start": 1374,
        "end": 1379,
        "from": "M1-0-P1",
        "to": "TP-S4"
      },
      {
        "unit": "M1-14",
        "site": "DL",
        "start": 1386,
        "end": 1391,
        "from": "M1-6-P1",
        "to": "DL-S4"
      },
      {
        "unit": "M1-15",
        "site": "TP",
        "start": 1389,
        "end": 1394,
        "from": "M1-0-P1",
        "to": "TP-S5"
      },
      {
        "unit": "M1-02",
        "site": "DL",
        "start": 1401,
        "end": 1406,
        "from": "M1-6-P1",
        "to": "DL-S5"
      },
      {
        "unit": "M1-01",
        "site": "TP",
        "start": 1404,
        "end": 1409,
        "from": "M1-0-P1",
        "to": "TP-S6"
      },
      {
        "unit": "M1-09",
        "site": "DL",
        "start": 1416,
        "end": 1421,
        "from": "M1-6-P1",
        "to": "DL-S6"
      },
      {
        "unit": "M1-03",
        "site": "TP",
        "start": 1419,
        "end": 1424,
        "from": "M1-0-P1",
        "to": "TP-S7"
      },
      {
        "unit": "M1-04",
        "site": "DL",
        "start": 1431,
        "end": 1436,
        "from": "M1-6-P1",
        "to": "DL-S7"
      },
      {
        "unit": "M1-10",
        "site": "TP",
        "start": 1434,
        "end": 1439,
        "from": "M1-0-P1",
        "to": "TP-S8"
      }
    ],
    "next_day_role": {
      "M1-11": "M1-01",
      "M1-06": "M1-03",
      "M1-13": "M1-05",
      "M1-08": "M1-07",
      "M1-15": "M1-09",
      "M1-01": "M1-11",
      "M1-03": "M1-13",
      "M1-10": "M1-15",
      "M1-05": "M1-02",
      "M1-12": "M1-04",
      "M1-07": "M1-06",
      "M1-14": "M1-08",
      "M1-02": "M1-10",
      "M1-09": "M1-12",
      "M1-04": "M1-14"
    },
    "reserves": {
      "M1-16": "TP-S9",
      "M1-17": "DL-S8"
    },
    "reference_cruise_kmh": [
      25.2333667663766,
      20.302135708813363
    ]
  },
  "source_notes": "Existing stations, distances and timetable retained. New engineering settings for local geometry, bridge, rolling stock, depot, transfer link. No urban-scale surveyed terrain or harbor bathymetry. Old Drive timetable is not the timetable authority.",
  "validation": {
    "grade": 14.666666666666666,
    "terminalTracks": {
      "M1-0": 5,
      "M1-6": 5
    },
    "peak": 5,
    "units": 15,
    "visits": 209,
    "moves": 30,
    "lastMove": 1439,
    "crossings": 110,
    "nightOverlap": 0,
    "cruise": [
      25.2333667663766,
      20.302135708813363
    ],
    "minTurn": 7
  },
  "implementation": {
    "status": "scheduled operation and continuous model",
    "line1_rolling_stock_only": true,
    "mainline_rails_drawn": true,
    "mainline_running_stock_not_yet_modeled": true,
    "transfer_line_infrastructure_only": true,
    "verification": "86400 sampled seconds; collision and block checks on Line 1, not independent engineering certification",
    "geometry": "local engineering coordinate system; exact turnouts and harbor survey remain outstanding"
  },
  "transfer_operation": {
    "id": "M1-X01",
    "metro_unit": "M1-17",
    "locomotive": "L16-02",
    "description": "非定期の搬入出訓練。ダレイ予備編成と機関車で受渡・牽引出場・推進入場・復帰を再現。",
    "window_min": [
      60,
      180
    ],
    "completion_min": 177,
    "train_length_m": 136,
    "loaded_mass_t": 360,
    "power_mode": "蓄電池走行",
    "charger": {
      "track": "HV-DL-R",
      "dc_output_kw": 60,
      "efficiency": 0.92
    },
    "mechanical": {
      "mass_t": 360,
      "grade_permille": 10,
      "accel_m_s2": 0.15,
      "brake_m_s2": 0.3,
      "rolling_resistance_permille": 3,
      "required_tractive_force_kn": 99.9108,
      "required_brake_force_kn": 143.316
    }
  },
  "maridia_depot": {
    "id": "MD",
    "name": "イラー・マリディア総合車庫",
    "source": "カラベイ_都市（マリディア駅と総合車庫の存在）",
    "geometry_status": "新規設計の局所連続線形。実地測量ではない。全線運用確定後に収容能力照査が必要。",
    "junction_chainage_from_yila_m": 30500,
    "distance_before_maridia_m": 2500,
    "mainline_chainage_from_transfer_junction_m": 22500,
    "mainline_extension_to_maridia_m": 25000,
    "rail_elevation_m": 5,
    "track_spacing_m": 6,
    "lead_m": 300,
    "lead_limit_kmh": 25,
    "storage_tracks": 8,
    "storage_length_m": 220,
    "inspection_tracks": 2,
    "inspection_length_m": 220,
    "wash_tracks": 1,
    "wash_length_m": 220,
    "reception_tracks": 2,
    "reception_length_m": 250,
    "locomotive_tracks": 2,
    "locomotive_length_m": 80,
    "headshunt_length_m": 260,
    "connection": "ハヴァレイキ線下り側から分岐、上下渡り線、車庫内受渡・留置・検修へ接続。搬入出線分岐と同一線路モデル上に配置。",
    "operation_status": "朝夕営業編成の出入庫、夜間留置、既存単機回送・検修運用を実装。日中の折返し・動的連動は別工程。",
    "locomotive_charger": {
      "track": "MD-L1",
      "dc_output_kw": 60,
      "efficiency": 0.92
    },
    "light_engine_exercise": {
      "id": "M1-X02",
      "unit": "L16-02",
      "window_min": [
        60,
        180
      ],
      "exclusive_both_main_tracks": true,
      "max_mainline_speed_kmh": 60,
      "max_yard_and_transfer_speed_kmh": 20,
      "completion_s": 9026.030072832034,
      "mode": "蓄電池単機、非定期・選択式。M1-X01とは排他的。ダレイ受渡線で折返し、総合車庫MD-L1に帰区・充電。",
      "protection": "全区間の夜間占有確認。逆方向運転は指令による両方向閉鎖を前提。動的連動ではない。"
    },
    "workshop": {
      "id": "MD-X01",
      "train": "KLV9-MD01",
      "locomotive": "L16-02",
      "speed_kmh": 15,
      "window_min": [
        60,
        180
      ],
      "purpose": "構内受入・牽引・検修・洗浄・留置・出庫準備。KLV9-MD01は検修運用での物理識別子。営業列車への配車は未実装。",
      "headshunt": "MD-accessを引上線兼用とし、本線分岐から20m以上離れて折返す。全構内進路排他。",
      "completion_min": 170,
      "train_length_m": 80,
      "coupled_length_m": 96,
      "coupled_mass_t": 272,
      "inspection_track": "MD-I1",
      "washing_track": "MD-W1",
      "storage_track": "MD-S4",
      "arrival_track": "MD-R1",
      "departure_track": "MD-R2",
      "traction_mode": "構内L16-02蓄電池牽引、検修後KLV-9自走。充放電・検修装置動作は未計算。",
      "minimum_junction_clearance_m": 94.04
    },
    "headshunt_note": "独立線ではなく300mの接続引上線を兼用。有効長260m。",
    "fleet_allocation": {
      "active_night": 2,
      "reserve": 1,
      "parking_peak": 3,
      "storage_assignments": [
        {
          "role": "営業用1",
          "track": "MD-S1"
        },
        {
          "role": "営業用2",
          "track": "MD-S2"
        },
        {
          "role": "検修予備",
          "track": "MD-S3",
          "unit": "KLV9-MD01"
        }
      ],
      "status": "営業用2編成のS1・S2夜間留置・朝夕本線出入庫を実装。S3は検修予備の計画配分。"
    },
    "east_access": {
      "id": "MD-EAST",
      "tracks": [
        "MD-S1-east",
        "MD-S2-east",
        "MD-east-lead",
        "MD-east-down",
        "MD-east-up"
      ],
      "speed_kmh": 25,
      "run_seconds": 300,
      "approach_clearance_s": 30,
      "operation": "営業用2編成の朝出庫・終業帰区。終着・始発の前後30秒表示と同じ車両IDで接続。共用連絡線を排他的に使用し、駅手前650mの両本線を回送接近時に事前確認。東側連絡線新設、S4を検修待機用へ変更。日中の全折返し・動的信号連動・地理測量は未実装。"
    }
  },
  "mainland_corridor": {
    "id": "HV-TP-MD",
    "station_codes": [
      "20",
      "05",
      "22"
    ],
    "chainages_m": [
      0,
      5000,
      38000
    ],
    "transfer_junction_m": 13000,
    "depot_junction_m": 35500,
    "track_count": 2,
    "track_spacing_m": 4.2,
    "rail_elevation_m": [
      8,
      4,
      5
    ],
    "block_max_m": 500,
    "clearance_s": 30,
    "observation_axis": "地下鉄と幹線の局所座標を展開して接続。幹線の走行計算と幹線カメラは幹線距離軸を使用し、地理測量座標ではない。",
    "operation": "126列車236駅間。下りは進入時刻、上りはイラー中央番線時刻順の固定順序。所定走行時分と停車時分は維持し区間全体を繰下げる。全線ダイヤへは未反映。"
  },
  "triport_mainline_depot": {
    "id": "HTP",
    "name": "トライポート幹線留置所",
    "gauge_mm": 1468.5,
    "voltage_v": 1500,
    "rail_elevation_m": 8,
    "storage_tracks": 20,
    "track_length_m": 180,
    "track_spacing_m": 6,
    "train_length_m": 80,
    "speed_kmh": 25,
    "land": {
      "x_min": -1550,
      "x_max": 100,
      "y_min": -205,
      "y_max": -35
    },
    "source": "1984年竣工のタネイ・トライポート人工島、既存地下鉄留置所と幹線駅、現行GitHubダイヤの留置需要。南側区画・寸法・配線は新規設計。空港制限表面・港湾用地との地理照合は未実施。",
    "operation": "営業18編成・予備2編成。1日36回の朝夕出入庫を営業運用IDに接続し、夜間の番線を26日周期で継承。S19・S20は予備専用。日中全折返し・動的信号連動・港湾空港敷地の測量照合は未実装。",
    "active_units": 18,
    "reserve_units": 2,
    "rail_elements": 62,
    "total_track_length_m": 6806.333774376093,
    "route_length_m": [
      488.4224156347975,
      1310.8482639798688
    ],
    "run_seconds": [
      96,
      215
    ],
    "shared_lead_clearance_s": 15
  },
  "radeiki_depot": {
    "id": "RD",
    "station_code": "29",
    "station_name": "ラデイキ",
    "chainage_km": 275.3,
    "storage_tracks": 11,
    "storage_length_m": 180,
    "track_spacing_m": 6,
    "active_units": 10,
    "reserve_unit": "HV-R03",
    "through_tracks": 2,
    "terminal_tracks": 4,
    "terminal_track_length_m": 340,
    "voltage_v": 1500,
    "gauge_mm": 1468.5,
    "speed_kmh": 20,
    "night_moves_per_day": 20,
    "day_turns_per_day": 20,
    "through_stops_per_day": 18,
    "clearance_s": 30,
    "source": "現行GitHubダイヤとカラベイ_鉄道・都市。山岳普通はハヴァレイキ線内。配線・寸法は新規局所設計。中央卸売市場の貨物引込線は未設計。",
    "operation": "朝夕20出入庫・日中20折返し・18途中停車と駅前後96営業走行。現行ダイヤを維持。局所配線の設計値で、隣駅までの地形・全線連動は別工程。",
    "reserve_units": 1,
    "platform_tracks": 6,
    "approach_scope_m": [
      -1300,
      1500
    ],
    "approach_runs_daily": 96,
    "terminal_approach_speed_kmh": 25,
    "through_approach_speed_kmh": 70
  }
};
if(typeof module!=='undefined')module.exports=Metro1Design;
