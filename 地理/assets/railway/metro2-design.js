// Metro Line 2 engineering design and timetable-derived operation slots.
const Metro2Design = {
  "schema": 1,
  "line": {
    "id": "metro2",
    "name": "地下鉄2号線",
    "gauge_mm": 1468.5,
    "track_count": 2,
    "running_side": "left",
    "voltage_v": 1500,
    "power": "rigid overhead conductor",
    "length_m": 8000,
    "max_speed_kmh": 80,
    "track_spacing_m": 4200,
    "stations": [
      {
        "id": "M2-0",
        "name": "マラゼイ",
        "chainage_m": 0,
        "rail_depth_m": 22,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_offsets_m": [
          -11.5,
          -2.1,
          2.1,
          11.5
        ],
        "platform_type": "two islands",
        "platform_width_m": 6.35,
        "station_box_internal_width_m": 28,
        "platform_screen_doors": "full-height synchronized with four door positions per car",
        "track_ids": [
          "M2-0-P1",
          "M2-0-P2",
          "M2-0-P3",
          "M2-0-P4"
        ]
      },
      {
        "id": "M2-1",
        "name": "ナナゼイ",
        "chainage_m": 2000,
        "rail_depth_m": 17,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_type": "two side platforms",
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17,
        "platform_screen_doors": "full-height synchronized with four door positions per car",
        "track_ids": [
          "M2-1-P1",
          "M2-1-P2"
        ]
      },
      {
        "id": "M2-2",
        "name": "ラグワー",
        "chainage_m": 4000,
        "rail_depth_m": 28,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_type": "two side platforms",
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17,
        "platform_screen_doors": "full-height synchronized with four door positions per car",
        "track_ids": [
          "M2-2-P1",
          "M2-2-P2"
        ]
      },
      {
        "id": "M2-3",
        "name": "フリカウ",
        "chainage_m": 6000,
        "rail_depth_m": 24,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_offsets_m": [
          -2.1,
          2.1
        ],
        "platform_type": "two side platforms",
        "platform_width_m": 4.5,
        "station_box_internal_width_m": 17,
        "platform_screen_doors": "full-height synchronized with four door positions per car",
        "track_ids": [
          "M2-3-P1",
          "M2-3-P2"
        ]
      },
      {
        "id": "M2-4",
        "name": "イマ",
        "chainage_m": 8000,
        "rail_depth_m": 14,
        "platform_length_m": 130,
        "platform_height_mm": 1050,
        "platform_edge_mm": 1525,
        "track_offsets_m": [
          -11.5,
          -2.1,
          2.1,
          11.5
        ],
        "platform_type": "two islands",
        "platform_width_m": 6.35,
        "station_box_internal_width_m": 28,
        "platform_screen_doors": "full-height synchronized with four door positions per car",
        "track_ids": [
          "M2-4-P1",
          "M2-4-P2",
          "M2-4-P3",
          "M2-4-P4"
        ]
      }
    ],
    "vertical_profile": [
      [
        -1200,
        -22
      ],
      [
        0,
        -22
      ],
      [
        150,
        -22
      ],
      [
        1850,
        -17
      ],
      [
        2150,
        -17
      ],
      [
        3850,
        -28
      ],
      [
        4150,
        -28
      ],
      [
        5850,
        -24
      ],
      [
        6150,
        -24
      ],
      [
        7850,
        -14
      ],
      [
        9200,
        -14
      ]
    ],
    "vertical_curve_length_m": 100,
    "minimum_horizontal_radius_m": 350,
    "structure": {
      "running_tunnel": "double-track rectangular reinforced-concrete box",
      "running_tunnel_internal_width_m": 9,
      "running_tunnel_internal_height_m": 6,
      "station_boxes_internal_height_m": 6.5,
      "overhead_contact_height_m": 4.5,
      "straight_envelope_width_m": 3.3
    },
    "signaling": {
      "system": "automatic block / ATS",
      "block_max_m": 500,
      "aspects": [
        "stop",
        "caution",
        "proceed"
      ],
      "terminal_route_reservation_s": 60,
      "terminal_track_speed_kmh": 35,
      "minimum_turn_min": 6,
      "terminal_fouling_distance_m": 220,
      "terminal_straight_end_m": 85,
      "terminal_minimum_radius_m": 150,
      "arrival_reservation_s": [
        -60,
        -6
      ],
      "departure_reservation_s": [
        -5,
        60
      ]
    },
    "terminal": {
      "platform_tracks": 4,
      "offsets_m": [
        -11.5,
        -2.1,
        2.1,
        11.5
      ],
      "island_width_m": 6.35,
      "parallel_routes": "overlapping reservations must use departure track number lower than arrival track number at west, reverse at east; same-minute arrival releases throat before departure sets route",
      "yard_access": "separate outer throat at both termini"
    },
    "station_depth_datum": "relative to local design datum, not surveyed ground elevations"
  },
  "vehicle": {
    "type_id": "KLV-M2",
    "manufacturer": "HmKZ",
    "new_design": true,
    "formation": "Tc-M-M-M-M-Tc",
    "cars_per_unit": 6,
    "unit_count": 11,
    "active": 9,
    "reserve": 2,
    "length_over_couplers_mm": 20000,
    "width_mm": 2900,
    "roof_height_mm": 3950,
    "floor_height_mm": 1100,
    "door_count_per_side": 4,
    "door_clear_width_mm": 1400,
    "wheel_diameter_mm": 860,
    "bogie_centres_mm": [
      3100,
      16900
    ],
    "max_speed_kmh": 90,
    "accel_kmh_s": 3.6,
    "service_brake_kmh_s": 4,
    "emergency_brake_kmh_s": 5,
    "motor_kw": 150,
    "motors_per_motor_car": 4,
    "motor_cars": 4,
    "continuous_kw": 2400,
    "design_loaded_mass_t": 288,
    "capacity_per_car": 140,
    "seats_per_car": 42,
    "capacity_per_unit": 840,
    "seats_per_unit": 252,
    "control": "VVVF",
    "brakes": "regenerative electric-command air",
    "coupler": "tightlock automatic electric connector",
    "livery": {
      "body": "#cbd0ce",
      "stripe": "#ca6531",
      "window": "#34454b"
    },
    "pantographs": 4,
    "normal_raised_pantographs": 2,
    "door_centres_mm": [
      3500,
      7850,
      12150,
      16500
    ],
    "wheelbase_mm": 2200,
    "assets": {
      "Tc": {
        "side": "klv-m2-tc-side.svg",
        "roof": "klv-m2-tc-roof.svg",
        "front": "klv-m2-front.svg"
      },
      "M": {
        "side": "klv-m2-m-side.svg",
        "roof": "klv-m2-m-roof.svg"
      }
    }
  },
  "sites": [
    {
      "id": "MZ",
      "name": "マラゼイ車両基地",
      "terminal": "M2-0",
      "location": "underground beyond terminal",
      "storage_tracks": 6,
      "inspection_tracks": 1,
      "wash_tracks": 1,
      "track_effective_length_m": 140,
      "headshunt_effective_length_m": 150,
      "lead_length_m": 220,
      "yard_speed_kmh": 20,
      "reserve_storage": "MZ-S6",
      "external_transfer": {
        "id": "M2-TL",
        "reception_tracks": 2,
        "reception_length_m": 180,
        "runaround_tracks": 1,
        "headshunt_length_m": 180
      }
    },
    {
      "id": "IM",
      "name": "イマ留置所",
      "terminal": "M2-4",
      "location": "underground beyond terminal",
      "storage_tracks": 5,
      "inspection_tracks": 1,
      "wash_tracks": 0,
      "track_effective_length_m": 140,
      "headshunt_effective_length_m": 150,
      "lead_length_m": 220,
      "yard_speed_kmh": 20,
      "reserve_storage": "IM-S5"
    }
  ],
  "schedule": {
    "source_sha": "5673fc8a1be0b8c5599babdfc7c49a43856c5483",
    "network_sha": "e9ccb2db263d8387755b308666efcebd7198ede0",
    "trips_per_day": 194,
    "minimum_headway_min": 7,
    "run_min": 6,
    "dwell_min": 1,
    "one_way_min": 27,
    "units": [
      {
        "id": "M2-01",
        "initial": "M2-0",
        "history": [
          {
            "id": "metro2-down-300",
            "dep": 300,
            "arr": 327,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-333",
            "dep": 333,
            "arr": 360,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-367",
            "dep": 367,
            "arr": 394,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-400",
            "dep": 400,
            "arr": 427,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-435",
            "dep": 435,
            "arr": 462,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-468",
            "dep": 468,
            "arr": 495,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-502",
            "dep": 502,
            "arr": 529,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-535",
            "dep": 535,
            "arr": 562,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-600",
            "dep": 600,
            "arr": 627,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-663",
            "dep": 663,
            "arr": 690,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-735",
            "dep": 735,
            "arr": 762,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-798",
            "dep": 798,
            "arr": 825,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-870",
            "dep": 870,
            "arr": 897,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-933",
            "dep": 933,
            "arr": 960,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-1005",
            "dep": 1005,
            "arr": 1032,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1045",
            "dep": 1045,
            "arr": 1072,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1080",
            "dep": 1080,
            "arr": 1107,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1113",
            "dep": 1113,
            "arr": 1140,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1147",
            "dep": 1147,
            "arr": 1174,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1180",
            "dep": 1180,
            "arr": 1207,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1230",
            "dep": 1230,
            "arr": 1257,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1293",
            "dep": 1293,
            "arr": 1320,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1365",
            "dep": 1365,
            "arr": 1392,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P1"
            }
          }
        ]
      },
      {
        "id": "M2-02",
        "initial": "M2-4",
        "history": [
          {
            "id": "metro2-up-303",
            "dep": 303,
            "arr": 330,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-345",
            "dep": 345,
            "arr": 372,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-378",
            "dep": 378,
            "arr": 405,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-412",
            "dep": 412,
            "arr": 439,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-445",
            "dep": 445,
            "arr": 472,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-480",
            "dep": 480,
            "arr": 507,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-513",
            "dep": 513,
            "arr": 540,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-555",
            "dep": 555,
            "arr": 582,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-618",
            "dep": 618,
            "arr": 645,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-690",
            "dep": 690,
            "arr": 717,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-753",
            "dep": 753,
            "arr": 780,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-825",
            "dep": 825,
            "arr": 852,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-888",
            "dep": 888,
            "arr": 915,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-960",
            "dep": 960,
            "arr": 987,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-1023",
            "dep": 1023,
            "arr": 1050,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-1057",
            "dep": 1057,
            "arr": 1084,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1090",
            "dep": 1090,
            "arr": 1117,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1125",
            "dep": 1125,
            "arr": 1152,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1158",
            "dep": 1158,
            "arr": 1185,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1192",
            "dep": 1192,
            "arr": 1219,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1248",
            "dep": 1248,
            "arr": 1275,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1320",
            "dep": 1320,
            "arr": 1347,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1383",
            "dep": 1383,
            "arr": 1410,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          }
        ]
      },
      {
        "id": "M2-03",
        "initial": "M2-0",
        "history": [
          {
            "id": "metro2-down-315",
            "dep": 315,
            "arr": 342,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-348",
            "dep": 348,
            "arr": 375,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-382",
            "dep": 382,
            "arr": 409,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-415",
            "dep": 415,
            "arr": 442,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-450",
            "dep": 450,
            "arr": 477,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-483",
            "dep": 483,
            "arr": 510,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-517",
            "dep": 517,
            "arr": 544,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-558",
            "dep": 558,
            "arr": 585,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-630",
            "dep": 630,
            "arr": 657,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-693",
            "dep": 693,
            "arr": 720,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-765",
            "dep": 765,
            "arr": 792,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-828",
            "dep": 828,
            "arr": 855,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-900",
            "dep": 900,
            "arr": 927,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-963",
            "dep": 963,
            "arr": 990,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1027",
            "dep": 1027,
            "arr": 1054,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1060",
            "dep": 1060,
            "arr": 1087,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1095",
            "dep": 1095,
            "arr": 1122,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1128",
            "dep": 1128,
            "arr": 1155,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1162",
            "dep": 1162,
            "arr": 1189,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1195",
            "dep": 1195,
            "arr": 1222,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1260",
            "dep": 1260,
            "arr": 1287,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-1323",
            "dep": 1323,
            "arr": 1350,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P3"
            }
          }
        ]
      },
      {
        "id": "M2-04",
        "initial": "M2-4",
        "history": [
          {
            "id": "metro2-up-318",
            "dep": 318,
            "arr": 345,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-360",
            "dep": 360,
            "arr": 387,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-393",
            "dep": 393,
            "arr": 420,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-427",
            "dep": 427,
            "arr": 454,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-460",
            "dep": 460,
            "arr": 487,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-495",
            "dep": 495,
            "arr": 522,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-528",
            "dep": 528,
            "arr": 555,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-585",
            "dep": 585,
            "arr": 612,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-648",
            "dep": 648,
            "arr": 675,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-720",
            "dep": 720,
            "arr": 747,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-783",
            "dep": 783,
            "arr": 810,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-855",
            "dep": 855,
            "arr": 882,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-918",
            "dep": 918,
            "arr": 945,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-990",
            "dep": 990,
            "arr": 1017,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1038",
            "dep": 1038,
            "arr": 1065,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1072",
            "dep": 1072,
            "arr": 1099,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1105",
            "dep": 1105,
            "arr": 1132,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1140",
            "dep": 1140,
            "arr": 1167,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1173",
            "dep": 1173,
            "arr": 1200,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1215",
            "dep": 1215,
            "arr": 1242,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-1278",
            "dep": 1278,
            "arr": 1305,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-1350",
            "dep": 1350,
            "arr": 1377,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          }
        ]
      },
      {
        "id": "M2-05",
        "initial": "M2-0",
        "history": [
          {
            "id": "metro2-down-330",
            "dep": 330,
            "arr": 357,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-363",
            "dep": 363,
            "arr": 390,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-397",
            "dep": 397,
            "arr": 424,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-430",
            "dep": 430,
            "arr": 457,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-465",
            "dep": 465,
            "arr": 492,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-498",
            "dep": 498,
            "arr": 525,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-532",
            "dep": 532,
            "arr": 559,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-588",
            "dep": 588,
            "arr": 615,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-660",
            "dep": 660,
            "arr": 687,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-723",
            "dep": 723,
            "arr": 750,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-795",
            "dep": 795,
            "arr": 822,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-858",
            "dep": 858,
            "arr": 885,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-930",
            "dep": 930,
            "arr": 957,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-993",
            "dep": 993,
            "arr": 1020,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1042",
            "dep": 1042,
            "arr": 1069,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1075",
            "dep": 1075,
            "arr": 1102,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1110",
            "dep": 1110,
            "arr": 1137,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1143",
            "dep": 1143,
            "arr": 1170,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1177",
            "dep": 1177,
            "arr": 1204,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1218",
            "dep": 1218,
            "arr": 1245,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1290",
            "dep": 1290,
            "arr": 1317,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1353",
            "dep": 1353,
            "arr": 1380,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          }
        ]
      },
      {
        "id": "M2-06",
        "initial": "M2-4",
        "history": [
          {
            "id": "metro2-up-370",
            "dep": 370,
            "arr": 397,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-405",
            "dep": 405,
            "arr": 432,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-438",
            "dep": 438,
            "arr": 465,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-472",
            "dep": 472,
            "arr": 499,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-505",
            "dep": 505,
            "arr": 532,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-540",
            "dep": 540,
            "arr": 567,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-603",
            "dep": 603,
            "arr": 630,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-675",
            "dep": 675,
            "arr": 702,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-738",
            "dep": 738,
            "arr": 765,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-810",
            "dep": 810,
            "arr": 837,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-873",
            "dep": 873,
            "arr": 900,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-945",
            "dep": 945,
            "arr": 972,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1008",
            "dep": 1008,
            "arr": 1035,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1050",
            "dep": 1050,
            "arr": 1077,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1083",
            "dep": 1083,
            "arr": 1110,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1117",
            "dep": 1117,
            "arr": 1144,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1150",
            "dep": 1150,
            "arr": 1177,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1185",
            "dep": 1185,
            "arr": 1212,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-1233",
            "dep": 1233,
            "arr": 1260,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-1305",
            "dep": 1305,
            "arr": 1332,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-1368",
            "dep": 1368,
            "arr": 1395,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P3"
            }
          }
        ]
      },
      {
        "id": "M2-07",
        "initial": "M2-0",
        "history": [
          {
            "id": "metro2-down-375",
            "dep": 375,
            "arr": 402,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-408",
            "dep": 408,
            "arr": 435,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-442",
            "dep": 442,
            "arr": 469,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-475",
            "dep": 475,
            "arr": 502,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-510",
            "dep": 510,
            "arr": 537,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-543",
            "dep": 543,
            "arr": 570,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-615",
            "dep": 615,
            "arr": 642,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-678",
            "dep": 678,
            "arr": 705,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-750",
            "dep": 750,
            "arr": 777,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-813",
            "dep": 813,
            "arr": 840,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-885",
            "dep": 885,
            "arr": 912,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-948",
            "dep": 948,
            "arr": 975,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1020",
            "dep": 1020,
            "arr": 1047,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1053",
            "dep": 1053,
            "arr": 1080,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1087",
            "dep": 1087,
            "arr": 1114,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1120",
            "dep": 1120,
            "arr": 1147,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1155",
            "dep": 1155,
            "arr": 1182,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1188",
            "dep": 1188,
            "arr": 1215,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1245",
            "dep": 1245,
            "arr": 1272,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1308",
            "dep": 1308,
            "arr": 1335,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1380",
            "dep": 1380,
            "arr": 1407,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          }
        ]
      },
      {
        "id": "M2-08",
        "initial": "M2-4",
        "history": [
          {
            "id": "metro2-up-385",
            "dep": 385,
            "arr": 412,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-420",
            "dep": 420,
            "arr": 447,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-453",
            "dep": 453,
            "arr": 480,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-487",
            "dep": 487,
            "arr": 514,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-520",
            "dep": 520,
            "arr": 547,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-570",
            "dep": 570,
            "arr": 597,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-633",
            "dep": 633,
            "arr": 660,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-705",
            "dep": 705,
            "arr": 732,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-768",
            "dep": 768,
            "arr": 795,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-840",
            "dep": 840,
            "arr": 867,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-903",
            "dep": 903,
            "arr": 930,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-975",
            "dep": 975,
            "arr": 1002,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1030",
            "dep": 1030,
            "arr": 1057,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1065",
            "dep": 1065,
            "arr": 1092,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1098",
            "dep": 1098,
            "arr": 1125,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1132",
            "dep": 1132,
            "arr": 1159,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1165",
            "dep": 1165,
            "arr": 1192,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1200",
            "dep": 1200,
            "arr": 1227,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1263",
            "dep": 1263,
            "arr": 1290,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1335",
            "dep": 1335,
            "arr": 1362,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P2"
            }
          }
        ]
      },
      {
        "id": "M2-09",
        "initial": "M2-0",
        "history": [
          {
            "id": "metro2-down-390",
            "dep": 390,
            "arr": 417,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-423",
            "dep": 423,
            "arr": 450,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-457",
            "dep": 457,
            "arr": 484,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-490",
            "dep": 490,
            "arr": 517,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-525",
            "dep": 525,
            "arr": 552,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-573",
            "dep": 573,
            "arr": 600,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P3",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-645",
            "dep": 645,
            "arr": 672,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P3",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-708",
            "dep": 708,
            "arr": 735,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-780",
            "dep": 780,
            "arr": 807,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-843",
            "dep": 843,
            "arr": 870,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-915",
            "dep": 915,
            "arr": 942,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-978",
            "dep": 978,
            "arr": 1005,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-1035",
            "dep": 1035,
            "arr": 1062,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P2"
            }
          },
          {
            "id": "metro2-up-1068",
            "dep": 1068,
            "arr": 1095,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P1",
              "departure": "M2-4-P2"
            }
          },
          {
            "id": "metro2-down-1102",
            "dep": 1102,
            "arr": 1129,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P1",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1135",
            "dep": 1135,
            "arr": 1162,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          },
          {
            "id": "metro2-down-1170",
            "dep": 1170,
            "arr": 1197,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P2",
              "arrival": "M2-4-P3"
            }
          },
          {
            "id": "metro2-up-1203",
            "dep": 1203,
            "arr": 1230,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P4",
              "departure": "M2-4-P3"
            }
          },
          {
            "id": "metro2-down-1275",
            "dep": 1275,
            "arr": 1302,
            "from": "M2-0",
            "to": "M2-4",
            "tracks": {
              "departure": "M2-0-P4",
              "arrival": "M2-4-P1"
            }
          },
          {
            "id": "metro2-up-1338",
            "dep": 1338,
            "arr": 1365,
            "from": "M2-4",
            "to": "M2-0",
            "tracks": {
              "arrival": "M2-0-P2",
              "departure": "M2-4-P1"
            }
          }
        ]
      }
    ],
    "visits": [
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 295,
        "end": 300,
        "kind": "first",
        "departure": "metro2-down-300",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 310,
        "end": 315,
        "kind": "first",
        "departure": "metro2-down-315",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 325,
        "end": 330,
        "kind": "first",
        "departure": "metro2-down-330",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 330,
        "end": 345,
        "kind": "turn",
        "arrival": "metro2-up-303",
        "departure": "metro2-down-345",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 345,
        "end": 360,
        "kind": "turn",
        "arrival": "metro2-up-318",
        "departure": "metro2-down-360",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 360,
        "end": 367,
        "kind": "turn",
        "arrival": "metro2-up-333",
        "departure": "metro2-down-367",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 370,
        "end": 375,
        "kind": "first",
        "departure": "metro2-down-375",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 375,
        "end": 382,
        "kind": "turn",
        "arrival": "metro2-up-348",
        "departure": "metro2-down-382",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 385,
        "end": 390,
        "kind": "first",
        "departure": "metro2-down-390",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 390,
        "end": 397,
        "kind": "turn",
        "arrival": "metro2-up-363",
        "departure": "metro2-down-397",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 397,
        "end": 405,
        "kind": "turn",
        "arrival": "metro2-up-370",
        "departure": "metro2-down-405",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 405,
        "end": 412,
        "kind": "turn",
        "arrival": "metro2-up-378",
        "departure": "metro2-down-412",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 412,
        "end": 420,
        "kind": "turn",
        "arrival": "metro2-up-385",
        "departure": "metro2-down-420",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 420,
        "end": 427,
        "kind": "turn",
        "arrival": "metro2-up-393",
        "departure": "metro2-down-427",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 427,
        "end": 435,
        "kind": "turn",
        "arrival": "metro2-up-400",
        "departure": "metro2-down-435",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 435,
        "end": 442,
        "kind": "turn",
        "arrival": "metro2-up-408",
        "departure": "metro2-down-442",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 442,
        "end": 450,
        "kind": "turn",
        "arrival": "metro2-up-415",
        "departure": "metro2-down-450",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 450,
        "end": 457,
        "kind": "turn",
        "arrival": "metro2-up-423",
        "departure": "metro2-down-457",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 457,
        "end": 465,
        "kind": "turn",
        "arrival": "metro2-up-430",
        "departure": "metro2-down-465",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 465,
        "end": 472,
        "kind": "turn",
        "arrival": "metro2-up-438",
        "departure": "metro2-down-472",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 472,
        "end": 480,
        "kind": "turn",
        "arrival": "metro2-up-445",
        "departure": "metro2-down-480",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 480,
        "end": 487,
        "kind": "turn",
        "arrival": "metro2-up-453",
        "departure": "metro2-down-487",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 487,
        "end": 495,
        "kind": "turn",
        "arrival": "metro2-up-460",
        "departure": "metro2-down-495",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 495,
        "end": 502,
        "kind": "turn",
        "arrival": "metro2-up-468",
        "departure": "metro2-down-502",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 502,
        "end": 510,
        "kind": "turn",
        "arrival": "metro2-up-475",
        "departure": "metro2-down-510",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 510,
        "end": 517,
        "kind": "turn",
        "arrival": "metro2-up-483",
        "departure": "metro2-down-517",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 517,
        "end": 525,
        "kind": "turn",
        "arrival": "metro2-up-490",
        "departure": "metro2-down-525",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 525,
        "end": 532,
        "kind": "turn",
        "arrival": "metro2-up-498",
        "departure": "metro2-down-532",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 532,
        "end": 540,
        "kind": "turn",
        "arrival": "metro2-up-505",
        "departure": "metro2-down-540",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 540,
        "end": 555,
        "kind": "turn",
        "arrival": "metro2-up-513",
        "departure": "metro2-down-555",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 547,
        "end": 570,
        "kind": "turn",
        "arrival": "metro2-up-520",
        "departure": "metro2-down-570",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 555,
        "end": 585,
        "kind": "turn",
        "arrival": "metro2-up-528",
        "departure": "metro2-down-585",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 562,
        "end": 600,
        "kind": "turn",
        "arrival": "metro2-up-535",
        "departure": "metro2-down-600",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 570,
        "end": 615,
        "kind": "turn",
        "arrival": "metro2-up-543",
        "departure": "metro2-down-615",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 585,
        "end": 630,
        "kind": "turn",
        "arrival": "metro2-up-558",
        "departure": "metro2-down-630",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 600,
        "end": 645,
        "kind": "turn",
        "arrival": "metro2-up-573",
        "departure": "metro2-down-645",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 615,
        "end": 660,
        "kind": "turn",
        "arrival": "metro2-up-588",
        "departure": "metro2-down-660",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 630,
        "end": 675,
        "kind": "turn",
        "arrival": "metro2-up-603",
        "departure": "metro2-down-675",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 645,
        "end": 690,
        "kind": "turn",
        "arrival": "metro2-up-618",
        "departure": "metro2-down-690",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 660,
        "end": 705,
        "kind": "turn",
        "arrival": "metro2-up-633",
        "departure": "metro2-down-705",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 675,
        "end": 720,
        "kind": "turn",
        "arrival": "metro2-up-648",
        "departure": "metro2-down-720",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 690,
        "end": 735,
        "kind": "turn",
        "arrival": "metro2-up-663",
        "departure": "metro2-down-735",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 705,
        "end": 750,
        "kind": "turn",
        "arrival": "metro2-up-678",
        "departure": "metro2-down-750",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 720,
        "end": 765,
        "kind": "turn",
        "arrival": "metro2-up-693",
        "departure": "metro2-down-765",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 735,
        "end": 780,
        "kind": "turn",
        "arrival": "metro2-up-708",
        "departure": "metro2-down-780",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 750,
        "end": 795,
        "kind": "turn",
        "arrival": "metro2-up-723",
        "departure": "metro2-down-795",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 765,
        "end": 810,
        "kind": "turn",
        "arrival": "metro2-up-738",
        "departure": "metro2-down-810",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 780,
        "end": 825,
        "kind": "turn",
        "arrival": "metro2-up-753",
        "departure": "metro2-down-825",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 795,
        "end": 840,
        "kind": "turn",
        "arrival": "metro2-up-768",
        "departure": "metro2-down-840",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 810,
        "end": 855,
        "kind": "turn",
        "arrival": "metro2-up-783",
        "departure": "metro2-down-855",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 825,
        "end": 870,
        "kind": "turn",
        "arrival": "metro2-up-798",
        "departure": "metro2-down-870",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 840,
        "end": 885,
        "kind": "turn",
        "arrival": "metro2-up-813",
        "departure": "metro2-down-885",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 855,
        "end": 900,
        "kind": "turn",
        "arrival": "metro2-up-828",
        "departure": "metro2-down-900",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 870,
        "end": 915,
        "kind": "turn",
        "arrival": "metro2-up-843",
        "departure": "metro2-down-915",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 885,
        "end": 930,
        "kind": "turn",
        "arrival": "metro2-up-858",
        "departure": "metro2-down-930",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 900,
        "end": 945,
        "kind": "turn",
        "arrival": "metro2-up-873",
        "departure": "metro2-down-945",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 915,
        "end": 960,
        "kind": "turn",
        "arrival": "metro2-up-888",
        "departure": "metro2-down-960",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 930,
        "end": 975,
        "kind": "turn",
        "arrival": "metro2-up-903",
        "departure": "metro2-down-975",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 945,
        "end": 990,
        "kind": "turn",
        "arrival": "metro2-up-918",
        "departure": "metro2-down-990",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 960,
        "end": 1005,
        "kind": "turn",
        "arrival": "metro2-up-933",
        "departure": "metro2-down-1005",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 975,
        "end": 1020,
        "kind": "turn",
        "arrival": "metro2-up-948",
        "departure": "metro2-down-1020",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 990,
        "end": 1027,
        "kind": "turn",
        "arrival": "metro2-up-963",
        "departure": "metro2-down-1027",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 1005,
        "end": 1035,
        "kind": "turn",
        "arrival": "metro2-up-978",
        "departure": "metro2-down-1035",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 1020,
        "end": 1042,
        "kind": "turn",
        "arrival": "metro2-up-993",
        "departure": "metro2-down-1042",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 1035,
        "end": 1050,
        "kind": "turn",
        "arrival": "metro2-up-1008",
        "departure": "metro2-down-1050",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 1050,
        "end": 1057,
        "kind": "turn",
        "arrival": "metro2-up-1023",
        "departure": "metro2-down-1057",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 1057,
        "end": 1065,
        "kind": "turn",
        "arrival": "metro2-up-1030",
        "departure": "metro2-down-1065",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 1065,
        "end": 1072,
        "kind": "turn",
        "arrival": "metro2-up-1038",
        "departure": "metro2-down-1072",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 1072,
        "end": 1080,
        "kind": "turn",
        "arrival": "metro2-up-1045",
        "departure": "metro2-down-1080",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 1080,
        "end": 1087,
        "kind": "turn",
        "arrival": "metro2-up-1053",
        "departure": "metro2-down-1087",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 1087,
        "end": 1095,
        "kind": "turn",
        "arrival": "metro2-up-1060",
        "departure": "metro2-down-1095",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 1095,
        "end": 1102,
        "kind": "turn",
        "arrival": "metro2-up-1068",
        "departure": "metro2-down-1102",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 1102,
        "end": 1110,
        "kind": "turn",
        "arrival": "metro2-up-1075",
        "departure": "metro2-down-1110",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 1110,
        "end": 1117,
        "kind": "turn",
        "arrival": "metro2-up-1083",
        "departure": "metro2-down-1117",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 1117,
        "end": 1125,
        "kind": "turn",
        "arrival": "metro2-up-1090",
        "departure": "metro2-down-1125",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 1125,
        "end": 1132,
        "kind": "turn",
        "arrival": "metro2-up-1098",
        "departure": "metro2-down-1132",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 1132,
        "end": 1140,
        "kind": "turn",
        "arrival": "metro2-up-1105",
        "departure": "metro2-down-1140",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 1140,
        "end": 1147,
        "kind": "turn",
        "arrival": "metro2-up-1113",
        "departure": "metro2-down-1147",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 1147,
        "end": 1155,
        "kind": "turn",
        "arrival": "metro2-up-1120",
        "departure": "metro2-down-1155",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 1155,
        "end": 1162,
        "kind": "turn",
        "arrival": "metro2-up-1128",
        "departure": "metro2-down-1162",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 1162,
        "end": 1170,
        "kind": "turn",
        "arrival": "metro2-up-1135",
        "departure": "metro2-down-1170",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 1170,
        "end": 1177,
        "kind": "turn",
        "arrival": "metro2-up-1143",
        "departure": "metro2-down-1177",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 1177,
        "end": 1185,
        "kind": "turn",
        "arrival": "metro2-up-1150",
        "departure": "metro2-down-1185",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 1185,
        "end": 1192,
        "kind": "turn",
        "arrival": "metro2-up-1158",
        "departure": "metro2-down-1192",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 1192,
        "end": 1200,
        "kind": "turn",
        "arrival": "metro2-up-1165",
        "departure": "metro2-down-1200",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 1200,
        "end": 1215,
        "kind": "turn",
        "arrival": "metro2-up-1173",
        "departure": "metro2-down-1215",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 1207,
        "end": 1230,
        "kind": "turn",
        "arrival": "metro2-up-1180",
        "departure": "metro2-down-1230",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 1215,
        "end": 1245,
        "kind": "turn",
        "arrival": "metro2-up-1188",
        "departure": "metro2-down-1245",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 1222,
        "end": 1260,
        "kind": "turn",
        "arrival": "metro2-up-1195",
        "departure": "metro2-down-1260",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 1230,
        "end": 1275,
        "kind": "turn",
        "arrival": "metro2-up-1203",
        "departure": "metro2-down-1275",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 1245,
        "end": 1290,
        "kind": "turn",
        "arrival": "metro2-up-1218",
        "departure": "metro2-down-1290",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 1260,
        "end": 1305,
        "kind": "turn",
        "arrival": "metro2-up-1233",
        "departure": "metro2-down-1305",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 1275,
        "end": 1320,
        "kind": "turn",
        "arrival": "metro2-up-1248",
        "departure": "metro2-down-1320",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-0",
        "start": 1290,
        "end": 1335,
        "kind": "turn",
        "arrival": "metro2-up-1263",
        "departure": "metro2-down-1335",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-0",
        "start": 1305,
        "end": 1350,
        "kind": "turn",
        "arrival": "metro2-up-1278",
        "departure": "metro2-down-1350",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-0",
        "start": 1320,
        "end": 1365,
        "kind": "turn",
        "arrival": "metro2-up-1293",
        "departure": "metro2-down-1365",
        "track": "M2-0-P3"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-0",
        "start": 1335,
        "end": 1380,
        "kind": "turn",
        "arrival": "metro2-up-1308",
        "departure": "metro2-down-1380",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-0",
        "start": 1350,
        "end": 1355,
        "kind": "last",
        "arrival": "metro2-up-1323",
        "track": "M2-0-P4"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-0",
        "start": 1365,
        "end": 1370,
        "kind": "last",
        "arrival": "metro2-up-1338",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-0",
        "start": 1380,
        "end": 1385,
        "kind": "last",
        "arrival": "metro2-up-1353",
        "track": "M2-0-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-0",
        "start": 1395,
        "end": 1400,
        "kind": "last",
        "arrival": "metro2-up-1368",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-0",
        "start": 1410,
        "end": 1415,
        "kind": "last",
        "arrival": "metro2-up-1383",
        "track": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 298,
        "end": 303,
        "kind": "first",
        "departure": "metro2-up-303",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 313,
        "end": 318,
        "kind": "first",
        "departure": "metro2-up-318",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 327,
        "end": 333,
        "kind": "turn",
        "arrival": "metro2-down-300",
        "departure": "metro2-up-333",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 342,
        "end": 348,
        "kind": "turn",
        "arrival": "metro2-down-315",
        "departure": "metro2-up-348",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 357,
        "end": 363,
        "kind": "turn",
        "arrival": "metro2-down-330",
        "departure": "metro2-up-363",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 365,
        "end": 370,
        "kind": "first",
        "departure": "metro2-up-370",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 372,
        "end": 378,
        "kind": "turn",
        "arrival": "metro2-down-345",
        "departure": "metro2-up-378",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 380,
        "end": 385,
        "kind": "first",
        "departure": "metro2-up-385",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 387,
        "end": 393,
        "kind": "turn",
        "arrival": "metro2-down-360",
        "departure": "metro2-up-393",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 394,
        "end": 400,
        "kind": "turn",
        "arrival": "metro2-down-367",
        "departure": "metro2-up-400",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 402,
        "end": 408,
        "kind": "turn",
        "arrival": "metro2-down-375",
        "departure": "metro2-up-408",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 409,
        "end": 415,
        "kind": "turn",
        "arrival": "metro2-down-382",
        "departure": "metro2-up-415",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 417,
        "end": 423,
        "kind": "turn",
        "arrival": "metro2-down-390",
        "departure": "metro2-up-423",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 424,
        "end": 430,
        "kind": "turn",
        "arrival": "metro2-down-397",
        "departure": "metro2-up-430",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 432,
        "end": 438,
        "kind": "turn",
        "arrival": "metro2-down-405",
        "departure": "metro2-up-438",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 439,
        "end": 445,
        "kind": "turn",
        "arrival": "metro2-down-412",
        "departure": "metro2-up-445",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 447,
        "end": 453,
        "kind": "turn",
        "arrival": "metro2-down-420",
        "departure": "metro2-up-453",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 454,
        "end": 460,
        "kind": "turn",
        "arrival": "metro2-down-427",
        "departure": "metro2-up-460",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 462,
        "end": 468,
        "kind": "turn",
        "arrival": "metro2-down-435",
        "departure": "metro2-up-468",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 469,
        "end": 475,
        "kind": "turn",
        "arrival": "metro2-down-442",
        "departure": "metro2-up-475",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 477,
        "end": 483,
        "kind": "turn",
        "arrival": "metro2-down-450",
        "departure": "metro2-up-483",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 484,
        "end": 490,
        "kind": "turn",
        "arrival": "metro2-down-457",
        "departure": "metro2-up-490",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 492,
        "end": 498,
        "kind": "turn",
        "arrival": "metro2-down-465",
        "departure": "metro2-up-498",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 499,
        "end": 505,
        "kind": "turn",
        "arrival": "metro2-down-472",
        "departure": "metro2-up-505",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 507,
        "end": 513,
        "kind": "turn",
        "arrival": "metro2-down-480",
        "departure": "metro2-up-513",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 514,
        "end": 520,
        "kind": "turn",
        "arrival": "metro2-down-487",
        "departure": "metro2-up-520",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 522,
        "end": 528,
        "kind": "turn",
        "arrival": "metro2-down-495",
        "departure": "metro2-up-528",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 529,
        "end": 535,
        "kind": "turn",
        "arrival": "metro2-down-502",
        "departure": "metro2-up-535",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 537,
        "end": 543,
        "kind": "turn",
        "arrival": "metro2-down-510",
        "departure": "metro2-up-543",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 544,
        "end": 558,
        "kind": "turn",
        "arrival": "metro2-down-517",
        "departure": "metro2-up-558",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 552,
        "end": 573,
        "kind": "turn",
        "arrival": "metro2-down-525",
        "departure": "metro2-up-573",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 559,
        "end": 588,
        "kind": "turn",
        "arrival": "metro2-down-532",
        "departure": "metro2-up-588",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 567,
        "end": 603,
        "kind": "turn",
        "arrival": "metro2-down-540",
        "departure": "metro2-up-603",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 582,
        "end": 618,
        "kind": "turn",
        "arrival": "metro2-down-555",
        "departure": "metro2-up-618",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 597,
        "end": 633,
        "kind": "turn",
        "arrival": "metro2-down-570",
        "departure": "metro2-up-633",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 612,
        "end": 648,
        "kind": "turn",
        "arrival": "metro2-down-585",
        "departure": "metro2-up-648",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 627,
        "end": 663,
        "kind": "turn",
        "arrival": "metro2-down-600",
        "departure": "metro2-up-663",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 642,
        "end": 678,
        "kind": "turn",
        "arrival": "metro2-down-615",
        "departure": "metro2-up-678",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 657,
        "end": 693,
        "kind": "turn",
        "arrival": "metro2-down-630",
        "departure": "metro2-up-693",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 672,
        "end": 708,
        "kind": "turn",
        "arrival": "metro2-down-645",
        "departure": "metro2-up-708",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 687,
        "end": 723,
        "kind": "turn",
        "arrival": "metro2-down-660",
        "departure": "metro2-up-723",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 702,
        "end": 738,
        "kind": "turn",
        "arrival": "metro2-down-675",
        "departure": "metro2-up-738",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 717,
        "end": 753,
        "kind": "turn",
        "arrival": "metro2-down-690",
        "departure": "metro2-up-753",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 732,
        "end": 768,
        "kind": "turn",
        "arrival": "metro2-down-705",
        "departure": "metro2-up-768",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 747,
        "end": 783,
        "kind": "turn",
        "arrival": "metro2-down-720",
        "departure": "metro2-up-783",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 762,
        "end": 798,
        "kind": "turn",
        "arrival": "metro2-down-735",
        "departure": "metro2-up-798",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 777,
        "end": 813,
        "kind": "turn",
        "arrival": "metro2-down-750",
        "departure": "metro2-up-813",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 792,
        "end": 828,
        "kind": "turn",
        "arrival": "metro2-down-765",
        "departure": "metro2-up-828",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 807,
        "end": 843,
        "kind": "turn",
        "arrival": "metro2-down-780",
        "departure": "metro2-up-843",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 822,
        "end": 858,
        "kind": "turn",
        "arrival": "metro2-down-795",
        "departure": "metro2-up-858",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 837,
        "end": 873,
        "kind": "turn",
        "arrival": "metro2-down-810",
        "departure": "metro2-up-873",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 852,
        "end": 888,
        "kind": "turn",
        "arrival": "metro2-down-825",
        "departure": "metro2-up-888",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 867,
        "end": 903,
        "kind": "turn",
        "arrival": "metro2-down-840",
        "departure": "metro2-up-903",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 882,
        "end": 918,
        "kind": "turn",
        "arrival": "metro2-down-855",
        "departure": "metro2-up-918",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 897,
        "end": 933,
        "kind": "turn",
        "arrival": "metro2-down-870",
        "departure": "metro2-up-933",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 912,
        "end": 948,
        "kind": "turn",
        "arrival": "metro2-down-885",
        "departure": "metro2-up-948",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 927,
        "end": 963,
        "kind": "turn",
        "arrival": "metro2-down-900",
        "departure": "metro2-up-963",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 942,
        "end": 978,
        "kind": "turn",
        "arrival": "metro2-down-915",
        "departure": "metro2-up-978",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 957,
        "end": 993,
        "kind": "turn",
        "arrival": "metro2-down-930",
        "departure": "metro2-up-993",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 972,
        "end": 1008,
        "kind": "turn",
        "arrival": "metro2-down-945",
        "departure": "metro2-up-1008",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 987,
        "end": 1023,
        "kind": "turn",
        "arrival": "metro2-down-960",
        "departure": "metro2-up-1023",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 1002,
        "end": 1030,
        "kind": "turn",
        "arrival": "metro2-down-975",
        "departure": "metro2-up-1030",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 1017,
        "end": 1038,
        "kind": "turn",
        "arrival": "metro2-down-990",
        "departure": "metro2-up-1038",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 1032,
        "end": 1045,
        "kind": "turn",
        "arrival": "metro2-down-1005",
        "departure": "metro2-up-1045",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 1047,
        "end": 1053,
        "kind": "turn",
        "arrival": "metro2-down-1020",
        "departure": "metro2-up-1053",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 1054,
        "end": 1060,
        "kind": "turn",
        "arrival": "metro2-down-1027",
        "departure": "metro2-up-1060",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 1062,
        "end": 1068,
        "kind": "turn",
        "arrival": "metro2-down-1035",
        "departure": "metro2-up-1068",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 1069,
        "end": 1075,
        "kind": "turn",
        "arrival": "metro2-down-1042",
        "departure": "metro2-up-1075",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 1077,
        "end": 1083,
        "kind": "turn",
        "arrival": "metro2-down-1050",
        "departure": "metro2-up-1083",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 1084,
        "end": 1090,
        "kind": "turn",
        "arrival": "metro2-down-1057",
        "departure": "metro2-up-1090",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 1092,
        "end": 1098,
        "kind": "turn",
        "arrival": "metro2-down-1065",
        "departure": "metro2-up-1098",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 1099,
        "end": 1105,
        "kind": "turn",
        "arrival": "metro2-down-1072",
        "departure": "metro2-up-1105",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 1107,
        "end": 1113,
        "kind": "turn",
        "arrival": "metro2-down-1080",
        "departure": "metro2-up-1113",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 1114,
        "end": 1120,
        "kind": "turn",
        "arrival": "metro2-down-1087",
        "departure": "metro2-up-1120",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 1122,
        "end": 1128,
        "kind": "turn",
        "arrival": "metro2-down-1095",
        "departure": "metro2-up-1128",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 1129,
        "end": 1135,
        "kind": "turn",
        "arrival": "metro2-down-1102",
        "departure": "metro2-up-1135",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 1137,
        "end": 1143,
        "kind": "turn",
        "arrival": "metro2-down-1110",
        "departure": "metro2-up-1143",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 1144,
        "end": 1150,
        "kind": "turn",
        "arrival": "metro2-down-1117",
        "departure": "metro2-up-1150",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 1152,
        "end": 1158,
        "kind": "turn",
        "arrival": "metro2-down-1125",
        "departure": "metro2-up-1158",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 1159,
        "end": 1165,
        "kind": "turn",
        "arrival": "metro2-down-1132",
        "departure": "metro2-up-1165",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 1167,
        "end": 1173,
        "kind": "turn",
        "arrival": "metro2-down-1140",
        "departure": "metro2-up-1173",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 1174,
        "end": 1180,
        "kind": "turn",
        "arrival": "metro2-down-1147",
        "departure": "metro2-up-1180",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 1182,
        "end": 1188,
        "kind": "turn",
        "arrival": "metro2-down-1155",
        "departure": "metro2-up-1188",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 1189,
        "end": 1195,
        "kind": "turn",
        "arrival": "metro2-down-1162",
        "departure": "metro2-up-1195",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 1197,
        "end": 1203,
        "kind": "turn",
        "arrival": "metro2-down-1170",
        "departure": "metro2-up-1203",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 1204,
        "end": 1218,
        "kind": "turn",
        "arrival": "metro2-down-1177",
        "departure": "metro2-up-1218",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 1212,
        "end": 1233,
        "kind": "turn",
        "arrival": "metro2-down-1185",
        "departure": "metro2-up-1233",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 1219,
        "end": 1248,
        "kind": "turn",
        "arrival": "metro2-down-1192",
        "departure": "metro2-up-1248",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 1227,
        "end": 1263,
        "kind": "turn",
        "arrival": "metro2-down-1200",
        "departure": "metro2-up-1263",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 1242,
        "end": 1278,
        "kind": "turn",
        "arrival": "metro2-down-1215",
        "departure": "metro2-up-1278",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 1257,
        "end": 1293,
        "kind": "turn",
        "arrival": "metro2-down-1230",
        "departure": "metro2-up-1293",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 1272,
        "end": 1308,
        "kind": "turn",
        "arrival": "metro2-down-1245",
        "departure": "metro2-up-1308",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-03",
        "terminal": "M2-4",
        "start": 1287,
        "end": 1323,
        "kind": "turn",
        "arrival": "metro2-down-1260",
        "departure": "metro2-up-1323",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-09",
        "terminal": "M2-4",
        "start": 1302,
        "end": 1338,
        "kind": "turn",
        "arrival": "metro2-down-1275",
        "departure": "metro2-up-1338",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-05",
        "terminal": "M2-4",
        "start": 1317,
        "end": 1353,
        "kind": "turn",
        "arrival": "metro2-down-1290",
        "departure": "metro2-up-1353",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-06",
        "terminal": "M2-4",
        "start": 1332,
        "end": 1368,
        "kind": "turn",
        "arrival": "metro2-down-1305",
        "departure": "metro2-up-1368",
        "track": "M2-4-P3"
      },
      {
        "unit": "M2-02",
        "terminal": "M2-4",
        "start": 1347,
        "end": 1383,
        "kind": "turn",
        "arrival": "metro2-down-1320",
        "departure": "metro2-up-1383",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-08",
        "terminal": "M2-4",
        "start": 1362,
        "end": 1367,
        "kind": "last",
        "arrival": "metro2-down-1335",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-04",
        "terminal": "M2-4",
        "start": 1377,
        "end": 1382,
        "kind": "last",
        "arrival": "metro2-down-1350",
        "track": "M2-4-P2"
      },
      {
        "unit": "M2-01",
        "terminal": "M2-4",
        "start": 1392,
        "end": 1397,
        "kind": "last",
        "arrival": "metro2-down-1365",
        "track": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "terminal": "M2-4",
        "start": 1407,
        "end": 1412,
        "kind": "last",
        "arrival": "metro2-down-1380",
        "track": "M2-4-P1"
      }
    ],
    "yardMoves": [
      {
        "unit": "M2-01",
        "site": "MZ",
        "start": 290,
        "end": 295,
        "from": "MZ-S1",
        "to": "M2-0-P1"
      },
      {
        "unit": "M2-02",
        "site": "IM",
        "start": 293,
        "end": 298,
        "from": "IM-S1",
        "to": "M2-4-P1"
      },
      {
        "unit": "M2-03",
        "site": "MZ",
        "start": 305,
        "end": 310,
        "from": "MZ-S2",
        "to": "M2-0-P1"
      },
      {
        "unit": "M2-04",
        "site": "IM",
        "start": 308,
        "end": 313,
        "from": "IM-S2",
        "to": "M2-4-P1"
      },
      {
        "unit": "M2-05",
        "site": "MZ",
        "start": 320,
        "end": 325,
        "from": "MZ-S3",
        "to": "M2-0-P1"
      },
      {
        "unit": "M2-06",
        "site": "IM",
        "start": 360,
        "end": 365,
        "from": "IM-S3",
        "to": "M2-4-P1"
      },
      {
        "unit": "M2-07",
        "site": "MZ",
        "start": 365,
        "end": 370,
        "from": "MZ-S4",
        "to": "M2-0-P1"
      },
      {
        "unit": "M2-08",
        "site": "IM",
        "start": 375,
        "end": 380,
        "from": "IM-S4",
        "to": "M2-4-P1"
      },
      {
        "unit": "M2-09",
        "site": "MZ",
        "start": 380,
        "end": 385,
        "from": "MZ-S5",
        "to": "M2-0-P1"
      },
      {
        "unit": "M2-03",
        "site": "MZ",
        "start": 1355,
        "end": 1360,
        "from": "M2-0-P4",
        "to": "MZ-S1"
      },
      {
        "unit": "M2-08",
        "site": "IM",
        "start": 1367,
        "end": 1372,
        "from": "M2-4-P2",
        "to": "IM-S1"
      },
      {
        "unit": "M2-09",
        "site": "MZ",
        "start": 1370,
        "end": 1375,
        "from": "M2-0-P2",
        "to": "MZ-S2"
      },
      {
        "unit": "M2-04",
        "site": "IM",
        "start": 1382,
        "end": 1387,
        "from": "M2-4-P2",
        "to": "IM-S2"
      },
      {
        "unit": "M2-05",
        "site": "MZ",
        "start": 1385,
        "end": 1390,
        "from": "M2-0-P2",
        "to": "MZ-S3"
      },
      {
        "unit": "M2-01",
        "site": "IM",
        "start": 1397,
        "end": 1402,
        "from": "M2-4-P1",
        "to": "IM-S3"
      },
      {
        "unit": "M2-06",
        "site": "MZ",
        "start": 1400,
        "end": 1405,
        "from": "M2-0-P1",
        "to": "MZ-S4"
      },
      {
        "unit": "M2-07",
        "site": "IM",
        "start": 1412,
        "end": 1417,
        "from": "M2-4-P1",
        "to": "IM-S4"
      },
      {
        "unit": "M2-02",
        "site": "MZ",
        "start": 1415,
        "end": 1420,
        "from": "M2-0-P1",
        "to": "MZ-S5"
      }
    ],
    "segment_profile": {
      "distance_m": 2000,
      "duration_s": 360,
      "acceleration_m_s2": 1,
      "brake_m_s2": 1.1111111111111112,
      "cruise_m_s": 5.639482141337035,
      "cruise_kmh": 20.302135708813324,
      "acceleration_s": 5.639482141337035,
      "brake_s": 5.075533927203331,
      "cruise_s": 349.28498393145964
    },
    "validation": {
      "visits": 203,
      "simultaneousMinute": 91,
      "parallelRoutes": 24,
      "peak": 3,
      "arrival_clear_before_stop_s": 6.708203932499369,
      "departure_front_enters_after_start_s": 7.0710678118654755,
      "arrival_first_entry_before_stop_s": 52.18771583880394,
      "departure_rear_clear_after_start_s": 52.46968994587079
    },
    "next_day_role": {
      "M2-03": "M2-01",
      "M2-09": "M2-03",
      "M2-05": "M2-05",
      "M2-06": "M2-07",
      "M2-02": "M2-09",
      "M2-08": "M2-02",
      "M2-04": "M2-04",
      "M2-01": "M2-06",
      "M2-07": "M2-08"
    },
    "initial_reserves": [
      "M2-10",
      "M2-11"
    ],
    "reserve_tracks": {
      "M2-10": "MZ-S6",
      "M2-11": "IM-S5"
    }
  },
  "source_notes": {
    "existing": [
      "GitHub network, timetable",
      "カラベイ_都市: east-west direct line; Marazei/Arkei Central transfer, Nanazei residential, Lagwa old town, Frikau religious facilities",
      "共通技術規格書第002版"
    ],
    "new_design": "Vehicle, depths, station cross-sections, terminal tracks, yard locations and operations are newly adopted fictional engineering settings. Relative depths are measured below a local flat design datum; no surveyed terrain is implied."
  },
  "transfer_link": {
    "id": "M2-TL",
    "name": "マラゼイ車輌搬入出線",
    "purpose": "non-revenue rolling stock delivery, removal, rescue and engineering vehicle transfer",
    "connection": {
      "line": "ハヴァレイキ線",
      "from_station": "26",
      "to_station": "27",
      "segment_length_m": 32300,
      "chainage_from_naki_m": 29800,
      "distance_before_arkei_central_m": 2500,
      "node": "HV-MZ-J",
      "junction": "single branch off down main, controlled crossover to up main",
      "mainline_turnout_limit_kmh": 40,
      "mainline_reception_track": {
        "id": "HV-MZ-R",
        "effective_length_m": 200
      },
      "mainline_running_tracks_unchanged": true
    },
    "destination": {
      "site": "MZ",
      "node": "MZ-TL-J",
      "connection": "outer yard throat; no traversal of passenger platforms",
      "reception_tracks": [
        {
          "id": "MZ-T1",
          "effective_length_m": 180
        },
        {
          "id": "MZ-T2",
          "effective_length_m": 180
        }
      ],
      "runaround_track": {
        "id": "MZ-TB",
        "effective_length_m": 180
      },
      "headshunt": {
        "id": "MZ-TH",
        "effective_length_m": 180
      },
      "storage_tracks_unchanged": 6,
      "inspection_tracks_unchanged": 1,
      "wash_tracks_unchanged": 1
    },
    "length_m": 2600,
    "track_count": 1,
    "gauge_mm": 1468.5,
    "voltage_v": 1500,
    "overhead": {
      "surface": "conventional catenary",
      "tunnel": "rigid overhead conductor",
      "section_break_m": 400,
      "independent_isolation": true,
      "contact_height_m": 4.9,
      "underground_contact_height_m": 4.5
    },
    "max_speed_kmh": 40,
    "yard_speed_kmh": 20,
    "minimum_radius_m": 250,
    "turnout_minimum_radius_m": 150,
    "vertical_curve_length_m": 100,
    "vertical_profile": [
      [
        0,
        0
      ],
      [
        400,
        0
      ],
      [
        2000,
        -22
      ],
      [
        2600,
        -22
      ]
    ],
    "portal_chainage_m": 400,
    "tunnel": {
      "internal_width_m": 5,
      "internal_height_m": 6,
      "single_track": true
    },
    "design_datum": "rail elevation at junction is set to local design datum 0; depot rail elevation -22m relative to same datum; actual surveyed alignment not specified",
    "maximum_transfer_train_length_m": 150,
    "maximum_loaded_axle_t": 20,
    "permitted_vehicles": [
      "KLV-M2",
      "compatible electric transfer locomotive",
      "compatible engineering and rescue vehicles"
    ],
    "coupling": "approved adapter between automatic freight coupler and metro tightlock where needed; continuous compatible brake and brake test required",
    "route_protection": {
      "exclusive_single_track": true,
      "ats": true,
      "direction_lock": true,
      "trap_points_at_both_interfaces": true,
      "interlocked_mainline_crossover": true,
      "occupancy_detection": true,
      "independent_power_section": true,
      "mainline_and_yard_route_conflict_check": true
    },
    "operations": {
      "regular_passenger_trips": false,
      "regular_freight_trips": false,
      "ad_hoc_only": true,
      "planned_window_min": [
        60,
        180
      ],
      "required_dispatch_approval": true,
      "required_maintenance_clearance": true,
      "normal_entry": "delivery train enters mainline reception track, receives branch authority, proceeds to MZ-T1 or MZ-T2; detach locomotive and run around if required; yard tractor or compatible metro control moves consist to inspection",
      "normal_exit": "reverse procedure; brake test and mainline route clearance before departure",
      "operation_model": "physical car IDs retained through mainline/branch/depot; non-revenue movements are separate from passenger timetable"
    },
    "graph": {
      "nodes": [
        "HV-D",
        "HV-U",
        "HV-MZ-J",
        "HV-MZ-R",
        "TL-P",
        "TL-B",
        "MZ-TL-J",
        "MZ-T1",
        "MZ-T2",
        "MZ-TB",
        "MZ-TH",
        "MZ-YARD"
      ],
      "edges": [
        [
          "HV-D",
          "HV-MZ-J"
        ],
        [
          "HV-U",
          "HV-MZ-J"
        ],
        [
          "HV-MZ-R",
          "HV-MZ-J"
        ],
        [
          "HV-MZ-J",
          "TL-P"
        ],
        [
          "TL-P",
          "TL-B"
        ],
        [
          "TL-B",
          "MZ-TL-J"
        ],
        [
          "MZ-TL-J",
          "MZ-T1"
        ],
        [
          "MZ-TL-J",
          "MZ-T2"
        ],
        [
          "MZ-TL-J",
          "MZ-TB"
        ],
        [
          "MZ-T1",
          "MZ-TH"
        ],
        [
          "MZ-T2",
          "MZ-TH"
        ],
        [
          "MZ-TB",
          "MZ-TH"
        ],
        [
          "MZ-TH",
          "MZ-YARD"
        ]
      ],
      "branch_edges_m": [
        400,
        1600,
        600
      ]
    },
    "validation": {
      "max_grade_permille": 13.75,
      "scheduled_mainline_crossings": 62,
      "earliest_mainline_segment_entry_min": 373.1818181818182,
      "latest_mainline_segment_exit_min": 1373.090909090909,
      "scheduled_overlap_in_window": 0,
      "existing_metro_services_unchanged": 194,
      "scope": "engineering design and timetable check; physical alignment, interlocking and traction verification to be implemented"
    }
  }
};
if(typeof module!=='undefined')module.exports=Metro2Design;
