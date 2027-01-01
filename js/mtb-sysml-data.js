/* GENERATED FROM mtb-suspension-twin/System-model/.cache/ast.json (OMG SysML v2 hash dcae5d06b7fa9e71) -- DO NOT EDIT BY HAND */
window.MTB_SYSML_MODEL = {
  "hash": "dcae5d06b7fa9e71",
  "astCount": 8776,
  "reqCount": 22,
  "verCount": 37,
  "verPassCount": 31,
  "ifaceCount": 27,
  "order": [
    "linkage",
    "shock",
    "rider",
    "terrain",
    "kinematics",
    "topology",
    "dynamics",
    "search",
    "viz"
  ],
  "f": {
    "linkage": {
      "n": "Define the bike",
      "sub": "pivots, bars, mass, idler",
      "ns": "src/+linkage",
      "def": "LinkageModule",
      "doc": "Loads, validates, and unit-converts Schema v1 linkage JSON files to SI.",
      "parts": [
        [
          "load",
          "src/+linkage/load.m"
        ]
      ],
      "inp": [],
      "req": [
        [
          "REQ-MST-003",
          "Every module shall obtain linkage geometry only through the linkage definition contract."
        ],
        [
          "REQ-MST-004",
          "The comparison set shall contain at least three production bikes inside the class envelope of REQ-MST-005 (decided: Yeti SB160, Evil Wreckoning LS, Trek Slash Gen 5, Forbidden Dreadnought V2), may add generic..."
        ],
        [
          "REQ-MST-005",
          "Every bike compared in S-1 to S-3, and every Phase 3 search candidate, shall lie inside one class envelope: 29 inch wheels front and rear, rear wheel travel 160 to 170 mm. Further envelope bounds (bottom..."
        ],
        [
          "REQ-MST-031",
          "Reference data exported from licensed tools (Linkage X3) shall not be committed; it lives in the ignored data/reference/local/. Published comparison figures against it are committed as images with a provenance..."
        ]
      ],
      "nv": 6,
      "nt": 22
    },
    "shock": {
      "n": "Model the shock",
      "sub": "air or coil, seals, bump stops",
      "ns": "src/+shock",
      "def": "ShockModule",
      "doc": "Loads shock definitions into fixed-shape SI structs (ADR-003), normalizes flat-ground sag and wheel-matched damping (D-6, D-17), and evaluates spring, asymmetric compression/rebound damping, and D-15 end stops (REQ-MST-017).",
      "parts": [
        [
          "auxForceLaw",
          "src/+shock/auxForceLaw.m"
        ],
        [
          "detectBottomOutEvents",
          "src/+shock/detectBottomOutEvents.m"
        ],
        [
          "forceLaw",
          "src/+shock/forceLaw.m"
        ],
        [
          "load",
          "src/+shock/load.m"
        ],
        [
          "normalize",
          "src/+shock/normalize.m"
        ]
      ],
      "inp": [
        [
          "kinematics",
          "KinematicSweepContract",
          "Kinematic sweep and classified failure contract (REQ-MST-001, REQ-MST-002)."
        ]
      ],
      "req": [
        [
          "REQ-MST-014",
          "The shock (spring type, spring parameters, damper curve) shall be an input through a shock definition separate from linkage geometry, so any shock can be fitted to any linkage."
        ],
        [
          "REQ-MST-017",
          "The dynamic shock force law shall include end stops at top-out and at full stroke, rising steeply enough that shock compression cannot pass the stroke by more than a stated small margin in any run, and every..."
        ],
        [
          "REQ-MST-024",
          "Open-ended generative topology synthesis shall support mobility-preserving M = 1 Assur-group graph mutations up to 8-bar linkages (N <= 8, J1 <= 10: dyad addition/pruning, revolute-prismatic joint..."
        ]
      ],
      "nv": 4,
      "nt": 16
    },
    "rider": {
      "n": "Control the rider",
      "sub": "3-DOF balance, ~1 Hz speed",
      "ns": "src/+rider",
      "def": "RiderModule",
      "doc": "Loads rider mass, CoM height, fore-aft split, posture, limb properties, and drivetrain gear/torque setup into SI structs (REQ-MST-013, REQ-MST-018), and evaluates passive limb compliance, active impedance, or 3-DOF separate-momentum terrain-preview (both drop and square-edge rise anticipation) Lyapunov MRAC adaptive balance plus longitudinal crank-torque and brake control laws at runtime (D-18).",
      "parts": [
        [
          "forceLaw",
          "src/+rider/forceLaw.m"
        ],
        [
          "load",
          "src/+rider/load.m"
        ],
        [
          "mracLaw",
          "src/+rider/mracLaw.m"
        ],
        [
          "staticWheelLoads",
          "src/+rider/staticWheelLoads.m"
        ]
      ],
      "inp": [],
      "req": [
        [
          "REQ-MST-013",
          "Rider mass, center of mass height and fore-aft position, posture, and limb stiffness and damping shall be inputs through a rider definition, never constants in code."
        ],
        [
          "REQ-MST-018",
          "The dynamic twin shall simulate unconstrained longitudinal frame motion (+X surge momentum, no treadmill) with separate rider torso mass/momentum, a torque-driven drivetrain (chain tension along exact..."
        ]
      ],
      "nv": 4,
      "nt": 16
    },
    "terrain": {
      "n": "Generate the trails",
      "sub": "10 seeded regimes, curbs to drops",
      "ns": "src/+terrain",
      "def": "TerrainModule",
      "doc": "Generates reproducible seeded road elevation, slope, 90 RPM pedaling, braking, drop, jump, multi-hit descent, and uphill rock-climb profiles SC-1..SC-12 with configurable flat lead-in (D-17, D-20, REQ-MST-018).",
      "parts": [
        [
          "generate",
          "src/+terrain/generate.m"
        ],
        [
          "iso8608Psd",
          "src/+terrain/iso8608Psd.m"
        ]
      ],
      "inp": [],
      "req": [
        [
          "REQ-MST-012",
          "Terrain profiles shall be exactly reproducible from a parameter set and seed."
        ],
        [
          "REQ-MST-025",
          "The digital twin shall model cartridge pivot bearing friction (constant lip-seal drag plus load-proportional rolling resistance with smooth zero-stiction regularization in both Tier 0 virtual-work estimation..."
        ]
      ],
      "nv": 3,
      "nt": 12
    },
    "kinematics": {
      "n": "Sweep the linkage",
      "sub": "< 0.01 mm fit, LR, anti-squat",
      "ns": "src/+kinematics",
      "def": "KinematicsModule",
      "doc": "Wraps simscape.multibody.KinematicsSolver (D-10) for sweep, travel interpolation (atTravel), closed-form curves, and deterministic failure classification (D-12, D-14, D-15).",
      "parts": [
        [
          "atTravel",
          "src/+kinematics/atTravel.m"
        ],
        [
          "curves",
          "src/+kinematics/curves.m"
        ],
        [
          "maxLeverageRatio",
          "src/+kinematics/maxLeverageRatio.m"
        ],
        [
          "minLeverageRatio",
          "src/+kinematics/minLeverageRatio.m"
        ],
        [
          "sweep",
          "src/+kinematics/sweep.m"
        ]
      ],
      "inp": [
        [
          "linkage",
          "LinkageContract",
          "ADR-002 / REQ-MST-003: sole channel for linkage geometry into consumers."
        ],
        [
          "rider",
          "RiderContract",
          "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
        ],
        [
          "search",
          "CandidateEvaluationContract",
          "REQ-MST-020: search feeds candidates through the identical linkage contract."
        ]
      ],
      "req": [
        [
          "REQ-MST-001",
          "The kinematic solver shall compute, over full wheel travel from a linkage definition: axle path, leverage ratio, anti-squat, anti-rise, and pedal kickback."
        ],
        [
          "REQ-MST-002",
          "The kinematic solver shall return a classified failure (for example lockout, toggle, shock stroke exceeded) for a configuration it cannot assemble, and shall never return numeric curves for one."
        ],
        [
          "REQ-MST-011",
          "The leverage ratio obtained from a quasi-static travel sweep of the dynamic model shall agree with the kinematic solver's leverage ratio for every topology in the comparison set."
        ],
        [
          "REQ-MST-013",
          "Rider mass, center of mass height and fore-aft position, posture, and limb stiffness and damping shall be inputs through a rider definition, never constants in code."
        ]
      ],
      "nv": 10,
      "nt": 32
    },
    "topology": {
      "n": "Invent new layouts",
      "sub": "~9 ms solver, buildability gates",
      "ns": "src/+topology",
      "def": "TopologyModule",
      "doc": "Path B generative planar topology synthesizer and ~5-10 ms analytical Tier 0 loop-closure kinematics engine across both the enumerated M = 1 atlas and open-ended Assur-group graph mutations up to 8-bar (N <= 8, J1 <= 10; R <-> P joint transmutation, arbitrary shock mount rewiring, optional M = 1 auxiliary mini-damper/spring, optional frame idler, canonical graph signature hashing, and full-travel packaging checks; REQ-MST-022, REQ-MST-023, REQ-MST-024). Converts every surviving graph into an exact Schema v1 SI LinkageStruct for authoritative Simscape Tier 1 and Tier 2 evaluation.",
      "parts": [
        [
          "atlas",
          "src/+topology/atlas.m"
        ],
        [
          "buildLinkage",
          "src/+topology/buildLinkage.m"
        ],
        [
          "checkPackaging",
          "src/+topology/checkPackaging.m"
        ],
        [
          "exportJson",
          "src/+topology/exportJson.m"
        ],
        [
          "graphInfo",
          "src/+topology/graphInfo.m"
        ],
        [
          "mutateGraph",
          "src/+topology/mutateGraph.m"
        ],
        [
          "screenCandidate",
          "src/+topology/screenCandidate.m"
        ],
        [
          "solveAnalytical",
          "src/+topology/solveAnalytical.m"
        ]
      ],
      "inp": [
        [
          "shock",
          "ShockForceLawContract",
          "ADR-003 / REQ-MST-017: runtime force and end-stop evaluation contract."
        ],
        [
          "rider",
          "RiderContract",
          "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
        ]
      ],
      "req": [
        [
          "REQ-MST-022",
          "Any fast analytical Tier 0 planar topology synthesizer shall enforce the Grubler-Kutzbach mobility invariant (M = 1), agree with the authoritative Simscape kinematic solver (REQ-MST-001) within 0.05 mm rear..."
        ],
        [
          "REQ-MST-023",
          "Buildable generative topology synthesis shall enforce full-travel rear tire clearance to fixed frame pivots and shock canister bodies, ground/bottom-bracket rock-strike clearance, minimum moving-bar length..."
        ],
        [
          "REQ-MST-024",
          "Open-ended generative topology synthesis shall support mobility-preserving M = 1 Assur-group graph mutations up to 8-bar linkages (N <= 8, J1 <= 10: dyad addition/pruning, revolute-prismatic joint..."
        ],
        [
          "REQ-MST-025",
          "The digital twin shall model cartridge pivot bearing friction (constant lip-seal drag plus load-proportional rolling resistance with smooth zero-stiction regularization in both Tier 0 virtual-work estimation..."
        ]
      ],
      "nv": 5,
      "nt": 29
    },
    "dynamics": {
      "n": "Simulate the ride",
      "sub": "free momentum, tires, drag",
      "ns": "src/+dynamics",
      "def": "DynamicsModule",
      "doc": "Programmatically builds the full 2-wheel free-longitudinal in-plane Simscape Multibody dynamic bike (free +X surge, +Y heave, and Rz pitch with no treadmill, no synthetic inertial pseudo-torque, and zero aero/rolling drag; rear linkage + telescopic front fork + front/rear wheel-radius contacts with tire friction clamp + torque-driven drivetrain + 3-DOF separate-momentum fore-aft/heave/pitch rider with drop/rise preview and Lyapunov MRAC adaptation, D-18, D-21, REQ-MST-018) from LinkageStruct, enforces post-assembly geometry check (CLAUDE.md rule 7), initializes at static equilibrium (StaticHold) before releasing at initial velocity v0 or controlled drop-rig entry, applies wheel-radius contact (REQ-MST-015) and ADR-003 shock force law (with Stribeck seal friction), records bottom-out events (REQ-MST-017), and computes M-1..M-7, speed retention, drivetrain work, 90 RPM pedal-bob loss, and MRAC metrics.",
      "parts": [
        [
          "DiagramBuilder",
          "src/+dynamics/DiagramBuilder.m"
        ],
        [
          "bearingFrictionLaw",
          "src/+dynamics/bearingFrictionLaw.m"
        ],
        [
          "bottomOutThreshold",
          "src/+dynamics/bottomOutThreshold.m"
        ],
        [
          "buildModel",
          "src/+dynamics/buildModel.m"
        ],
        [
          "computeKickback",
          "src/+dynamics/computeKickback.m"
        ],
        [
          "computeMetrics",
          "src/+dynamics/computeMetrics.m"
        ],
        [
          "defaultBikeParams",
          "src/+dynamics/defaultBikeParams.m"
        ],
        [
          "previewTerrain",
          "src/+dynamics/previewTerrain.m"
        ],
        [
          "quasiStaticSweep",
          "src/+dynamics/quasiStaticSweep.m"
        ],
        [
          "runUnitOscillator",
          "src/+dynamics/runUnitOscillator.m"
        ],
        [
          "simulate",
          "src/+dynamics/simulate.m"
        ],
        [
          "tireForceLaw",
          "src/+dynamics/tireForceLaw.m"
        ],
        [
          "wheelContactEnvelope",
          "src/+dynamics/wheelContactEnvelope.m"
        ]
      ],
      "inp": [
        [
          "linkage",
          "LinkageContract",
          "ADR-002 / REQ-MST-003: sole channel for linkage geometry into consumers."
        ],
        [
          "shock",
          "ShockDataContract, ShockForceLawContract",
          "ADR-003 / REQ-MST-014: separate shock parameter contract. ADR-003 / REQ-MST-017: runtime force and end-stop evaluation contract."
        ],
        [
          "rider",
          "RiderForceLawContract, RiderContract",
          "D-18: runtime passive limb compliance + optional active impedance/pumping force loop. REQ-MST-013: rider mass, CoM, posture, limb..."
        ],
        [
          "terrain",
          "TerrainContract",
          "Seeded deterministic terrain and pedaling input contract (REQ-MST-012)."
        ],
        [
          "kinematics",
          "KinematicSweepContract",
          "Kinematic sweep and classified failure contract (REQ-MST-001, REQ-MST-002)."
        ],
        [
          "search",
          "CandidateEvaluationContract",
          "REQ-MST-020: search feeds candidates through the identical linkage contract."
        ]
      ],
      "req": [
        [
          "REQ-MST-010",
          "The dynamic twin shall simulate bike plus lumped rider over a single rounded bump, a square edge, band-limited chatter, and steady pedaling on flat ground and on chatter, reporting axle displacement, shock..."
        ],
        [
          "REQ-MST-011",
          "The leverage ratio obtained from a quasi-static travel sweep of the dynamic model shall agree with the kinematic solver's leverage ratio for every topology in the comparison set."
        ],
        [
          "REQ-MST-013",
          "Rider mass, center of mass height and fore-aft position, posture, and limb stiffness and damping shall be inputs through a rider definition, never constants in code."
        ],
        [
          "REQ-MST-015",
          "Terrain shall reach the wheel through a wheel contact model that accounts for wheel radius, so a square edge is never applied as a raw step at the contact point."
        ],
        [
          "REQ-MST-016",
          "Every dynamic run shall compute all outcome metrics M-1 to M-6 as defined in VALIDATION_PLAN section 3, with the definitions fixed before any study runs."
        ],
        [
          "REQ-MST-017",
          "The dynamic shock force law shall include end stops at top-out and at full stroke, rising steeply enough that shock compression cannot pass the stroke by more than a stated small margin in any run, and every..."
        ],
        [
          "REQ-MST-018",
          "The dynamic twin shall simulate unconstrained longitudinal frame motion (+X surge momentum, no treadmill) with separate rider torso mass/momentum, a torque-driven drivetrain (chain tension along exact..."
        ],
        [
          "REQ-MST-024",
          "Open-ended generative topology synthesis shall support mobility-preserving M = 1 Assur-group graph mutations up to 8-bar linkages (N <= 8, J1 <= 10: dyad addition/pruning, revolute-prismatic joint..."
        ],
        [
          "REQ-MST-025",
          "The digital twin shall model cartridge pivot bearing friction (constant lip-seal drag plus load-proportional rolling resistance with smooth zero-stiction regularization in both Tier 0 virtual-work estimation..."
        ]
      ],
      "nv": 17,
      "nt": 48
    },
    "search": {
      "n": "Find the winners",
      "sub": "MAP-Elites + 10-trail Atlas",
      "ns": "src/+search",
      "def": "SearchModule",
      "doc": "Tiered evolutionary Pareto search over pivot positions (Tier 1 kinematic GA, Tier 2 dynamic surrogateopt over terrain seeds, Tier 3 patternsearch polish), discarding REQ-MST-002 classified failures as infeasible (REQ-MST-020, REQ-MST-021).",
      "parts": [
        [
          "applyCandidate",
          "src/+search/applyCandidate.m"
        ],
        [
          "clusterPerformanceAtlas",
          "src/+search/clusterPerformanceAtlas.m"
        ],
        [
          "designSpace",
          "src/+search/designSpace.m"
        ],
        [
          "evaluateDynamic",
          "src/+search/evaluateDynamic.m"
        ],
        [
          "evaluateExpandedBattery",
          "src/+search/evaluateExpandedBattery.m"
        ],
        [
          "evaluateKinematic",
          "src/+search/evaluateKinematic.m"
        ],
        [
          "paretoFront",
          "src/+search/paretoFront.m"
        ],
        [
          "runMixedSearch",
          "src/+search/runMixedSearch.m"
        ],
        [
          "runOpenTopologySynthesis",
          "src/+search/runOpenTopologySynthesis.m"
        ],
        [
          "runTopologySynthesis",
          "src/+search/runTopologySynthesis.m"
        ]
      ],
      "inp": [
        [
          "linkage",
          "LinkageContract",
          "ADR-002 / REQ-MST-003: sole channel for linkage geometry into consumers."
        ],
        [
          "shock",
          "ShockDataContract",
          "ADR-003 / REQ-MST-014: separate shock parameter contract."
        ],
        [
          "rider",
          "RiderContract",
          "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
        ],
        [
          "terrain",
          "TerrainContract",
          "Seeded deterministic terrain and pedaling input contract (REQ-MST-012)."
        ],
        [
          "kinematics",
          "KinematicCurvesContract, KinematicSweepContract",
          "Anti-squat, anti-rise, chain growth, and kickback contract (REQ-MST-001). Kinematic sweep and classified failure contract..."
        ],
        [
          "topology",
          "TopologySynthesisContract",
          "REQ-MST-022: Path B Tier 0 analytical graph synthesis and screening into SearchModule before Simscape Tier 1/2 verification."
        ],
        [
          "dynamics",
          "DynamicResultsContract",
          "Dynamic time-history and M-1..M-7 metrics contract (REQ-MST-010, REQ-MST-016)."
        ]
      ],
      "req": [
        [
          "REQ-MST-005",
          "Every bike compared in S-1 to S-3, and every Phase 3 search candidate, shall lie inside one class envelope: 29 inch wheels front and rear, rear wheel travel 160 to 170 mm. Further envelope bounds (bottom..."
        ],
        [
          "REQ-MST-020",
          "Search candidates shall be scored by the same kinematic and dynamic code, through the same contract, as the comparison set."
        ],
        [
          "REQ-MST-021",
          "The search shall treat a classified failure from REQ-MST-002 as an infeasible candidate and continue."
        ],
        [
          "REQ-MST-024",
          "Open-ended generative topology synthesis shall support mobility-preserving M = 1 Assur-group graph mutations up to 8-bar linkages (N <= 8, J1 <= 10: dyad addition/pruning, revolute-prismatic joint..."
        ],
        [
          "REQ-MST-025",
          "The digital twin shall model cartridge pivot bearing friction (constant lip-seal drag plus load-proportional rolling resistance with smooth zero-stiction regularization in both Tier 0 virtual-work estimation..."
        ]
      ],
      "nv": 7,
      "nt": 31
    },
    "viz": {
      "n": "Plot and animate",
      "sub": "6-panel sheets, 10-test MP4s",
      "ns": "src/+viz",
      "def": "VizModule",
      "doc": "Produces regenerable publication figures, standard 6-panel suspension engineering datasheets (shock force vs compression, wheel rate, axle path, leverage ratio, anti-squat/rise, kickback), and 2D MATLAB graphics + VideoWriter MP4 animations (CLAUDE.md rule 14, REQ-MST-030).",
      "parts": [
        [
          "animateDynamic",
          "src/+viz/animateDynamic.m"
        ],
        [
          "plotDesignSheet",
          "src/+viz/plotDesignSheet.m"
        ],
        [
          "plotDynamicRun",
          "src/+viz/plotDynamicRun.m"
        ],
        [
          "plotKinematicsComparison",
          "src/+viz/plotKinematicsComparison.m"
        ],
        [
          "plotParetoFront",
          "src/+viz/plotParetoFront.m"
        ],
        [
          "plotStudySummary",
          "src/+viz/plotStudySummary.m"
        ],
        [
          "renderBikePose",
          "src/+viz/renderBikePose.m"
        ]
      ],
      "inp": [
        [
          "shock",
          "ShockForceLawContract",
          "ADR-003 / REQ-MST-017: runtime force and end-stop evaluation contract."
        ],
        [
          "kinematics",
          "KinematicCurvesContract, KinematicSweepContract",
          "Anti-squat, anti-rise, chain growth, and kickback contract (REQ-MST-001). Kinematic sweep and classified failure contract..."
        ],
        [
          "dynamics",
          "DynamicResultsContract",
          "Dynamic time-history and M-1..M-7 metrics contract (REQ-MST-010, REQ-MST-016)."
        ],
        [
          "search",
          "SearchResultsContract",
          "D-8: Pareto front exported for visualization and comparison plots."
        ]
      ],
      "req": [
        [
          "REQ-MST-025",
          "The digital twin shall model cartridge pivot bearing friction (constant lip-seal drag plus load-proportional rolling resistance with smooth zero-stiction regularization in both Tier 0 virtual-work estimation..."
        ],
        [
          "REQ-MST-030",
          "Every published figure and animation shall be regenerable from committed code and data by one build task from a clean clone."
        ]
      ],
      "nv": 3,
      "nt": 33
    }
  },
  "parts": [
    [
      "linkage",
      0,
      "Define the bike",
      "src/+linkage",
      1
    ],
    [
      "shock",
      1,
      "Model the shock",
      "src/+shock",
      5
    ],
    [
      "rider",
      2,
      "Control the rider",
      "src/+rider",
      4
    ],
    [
      "terrain",
      3,
      "Generate the trails",
      "src/+terrain",
      2
    ],
    [
      "kinematics",
      4,
      "Sweep the linkage",
      "src/+kinematics",
      5
    ],
    [
      "topology",
      5,
      "Invent new layouts",
      "src/+topology",
      8
    ],
    [
      "dynamics",
      6,
      "Simulate the ride",
      "src/+dynamics",
      13
    ],
    [
      "search",
      7,
      "Find the winners",
      "src/+search",
      10
    ],
    [
      "viz",
      8,
      "Plot and animate",
      "src/+viz",
      7
    ]
  ],
  "edges": [
    [
      6,
      7,
      "DynamicResultsContract",
      "dynToSearch",
      "resultsToSearch",
      "dynamicIn",
      "Dynamic time-history and M-1..M-7 metrics contract (REQ-MST-010, REQ-MST-016)."
    ],
    [
      6,
      8,
      "DynamicResultsContract",
      "dynToViz",
      "resultsToViz",
      "dynamicIn",
      "Dynamic time-history and M-1..M-7 metrics contract (REQ-MST-010, REQ-MST-016)."
    ],
    [
      4,
      6,
      "KinematicSweepContract",
      "kinToDynRef",
      "sweepToDynamics",
      "kinRefIn",
      "Kinematic sweep and classified failure contract (REQ-MST-001, REQ-MST-002)."
    ],
    [
      4,
      7,
      "KinematicCurvesContract",
      "kinCurvesToSearch",
      "curvesToSearch",
      "curvesIn",
      "Anti-squat, anti-rise, chain growth, and kickback contract (REQ-MST-001)."
    ],
    [
      4,
      7,
      "KinematicSweepContract",
      "kinSweepToSearch",
      "sweepToSearch",
      "sweepIn",
      "Kinematic sweep and classified failure contract (REQ-MST-001, REQ-MST-002)."
    ],
    [
      4,
      1,
      "KinematicSweepContract",
      "kinToShockNorm",
      "sweepToShock",
      "kinSagIn",
      "Kinematic sweep and classified failure contract (REQ-MST-001, REQ-MST-002)."
    ],
    [
      4,
      8,
      "KinematicCurvesContract",
      "kinCurvesToViz",
      "curvesToViz",
      "curvesIn",
      "Anti-squat, anti-rise, chain growth, and kickback contract (REQ-MST-001)."
    ],
    [
      4,
      8,
      "KinematicSweepContract",
      "kinSweepToViz",
      "sweepToViz",
      "sweepIn",
      "Kinematic sweep and classified failure contract (REQ-MST-001, REQ-MST-002)."
    ],
    [
      0,
      6,
      "LinkageContract",
      "linkageToDyn",
      "linkageToDynamics",
      "linkageIn",
      "ADR-002 / REQ-MST-003: sole channel for linkage geometry into consumers."
    ],
    [
      0,
      4,
      "LinkageContract",
      "linkageToKin",
      "linkageToKinematics",
      "linkageIn",
      "ADR-002 / REQ-MST-003: sole channel for linkage geometry into consumers."
    ],
    [
      0,
      7,
      "LinkageContract",
      "linkageToSearch",
      "linkageToSearch",
      "seedLinkageIn",
      "ADR-002 / REQ-MST-003: sole channel for linkage geometry into consumers."
    ],
    [
      2,
      6,
      "RiderForceLawContract",
      "riderForceLoop",
      "riderForceLawService",
      "riderForceClient",
      "D-18: runtime passive limb compliance + optional active impedance/pumping force loop."
    ],
    [
      2,
      6,
      "RiderContract",
      "riderToDyn",
      "riderToDynamics",
      "riderIn",
      "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
    ],
    [
      2,
      4,
      "RiderContract",
      "riderToKin",
      "riderToKinematics",
      "riderIn",
      "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
    ],
    [
      2,
      7,
      "RiderContract",
      "riderToSearch",
      "riderToSearch",
      "riderIn",
      "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
    ],
    [
      2,
      5,
      "RiderContract",
      "riderToTopology",
      "riderToTopology",
      "riderIn",
      "REQ-MST-013: rider mass, CoM, posture, limb properties, and control mode."
    ],
    [
      7,
      6,
      "CandidateEvaluationContract",
      "searchCandToDyn",
      "candidateToDynamics",
      "candidateIn",
      "REQ-MST-020: search feeds candidates through the identical linkage contract."
    ],
    [
      7,
      4,
      "CandidateEvaluationContract",
      "searchCandToKin",
      "candidateToKinematics",
      "candidateIn",
      "REQ-MST-020: search feeds candidates through the identical linkage contract."
    ],
    [
      7,
      8,
      "SearchResultsContract",
      "searchToViz",
      "paretoOut",
      "paretoIn",
      "D-8: Pareto front exported for visualization and comparison plots."
    ],
    [
      1,
      6,
      "ShockDataContract",
      "shockDataToDyn",
      "shockDataToDynamics",
      "shockDataIn",
      "ADR-003 / REQ-MST-014: separate shock parameter contract."
    ],
    [
      1,
      6,
      "ShockForceLawContract",
      "shockForceLoop",
      "forceLawService",
      "shockForceClient",
      "ADR-003 / REQ-MST-017: runtime force and end-stop evaluation contract."
    ],
    [
      1,
      7,
      "ShockDataContract",
      "shockDataToSearch",
      "shockDataToSearch",
      "shockIn",
      "ADR-003 / REQ-MST-014: separate shock parameter contract."
    ],
    [
      1,
      5,
      "ShockForceLawContract",
      "shockForceToTopo",
      "forceLawToTopology",
      "shockForceIn",
      "ADR-003 / REQ-MST-017: runtime force and end-stop evaluation contract."
    ],
    [
      1,
      8,
      "ShockForceLawContract",
      "shockForceToViz",
      "forceLawToViz",
      "shockForceIn",
      "ADR-003 / REQ-MST-017: runtime force and end-stop evaluation contract."
    ],
    [
      3,
      6,
      "TerrainContract",
      "terrainToDyn",
      "terrainToDynamics",
      "terrainIn",
      "Seeded deterministic terrain and pedaling input contract (REQ-MST-012)."
    ],
    [
      3,
      7,
      "TerrainContract",
      "terrainToSearch",
      "terrainToSearch",
      "terrainIn",
      "Seeded deterministic terrain and pedaling input contract (REQ-MST-012)."
    ],
    [
      5,
      7,
      "TopologySynthesisContract",
      "topologyToSearch",
      "synthToSearch",
      "topologyIn",
      "REQ-MST-022: Path B Tier 0 analytical graph synthesis and screening into SearchModule before Simscape Tier 1/2 verification."
    ]
  ],
  "req": [
    {
      "id": "REQ-MST-018",
      "t": "Real momentum, no treadmill",
      "s": "The dynamic twin shall simulate unconstrained longitudinal frame motion (+X surge momentum, no treadmill) with separate rider torso mass/momentum, a torque-driven drivetrain (chain tension along exact chainline plus rear tire traction clamped by unilateral normal force), unilateral braking with rear caliper torque reaction, zero synthetic inertial pseudo-torques, and zero aerodynamic or rolling drag. Terrain lookahead preview shall anticipate both drops and upcoming square-edge rises so the adaptive rider shifts weight rearward before impact, and 90 RPM pedal-bob suspension loss shall be isolated to its own dedicated pedaling test scenarios (SC-4/SC-5).",
      "rat": "True 2D energy conservation reveals how geometries carry speed over square edges and rock gardens, captures physical anti-squat/rise under climbing torque and anti-rise under descent braking directly from Newton's laws, and separates climbing-over-rocks from descending-over-rocks geometry trade-offs.",
      "phase": "Phase 2-4",
      "by": [
        [
          "dynamics",
          1
        ],
        [
          "rider",
          1
        ]
      ],
      "v": [
        [
          "DT-17",
          "Test",
          "Pass",
          [
            "DynamicsTest: dt17FreeLongitudinalMomen...",
            "RiderTest: previewRiseAnticipationAndDr...",
            "TerrainTest: sc12ClimbRocksAndLongitudi..."
          ],
          4
        ]
      ],
      "o": [
        [
          "SN-1",
          "A reader (engineer, hiring manager, rider) can see how several distinct, real rear suspension layouts behave over...",
          "stakeholder need"
        ],
        [
          "SN-3",
          "A reader can see whether and how much rider position (center of mass height, fore-aft weight distribution, seated...",
          "stakeholder need"
        ]
      ]
    },
    {
      "id": "REQ-MST-023",
      "t": "Linkages must be buildable",
      "s": "Buildable generative topology synthesis shall enforce full-travel rear tire clearance to fixed frame pivots and shock canister bodies, ground/bottom-bracket rock-strike clearance, minimum moving-bar length, frame-pivot and BB bearing clearance, and a peak bearing load ceiling in Tier 0 without imposing artificial 2D front-triangle or seat-tube dropper exclusion boxes, and shall accept all four reference production bikes with zero false rejections.",
      "rat": "Unconstrained kinematic optimization produces unbuildable geometry (rear tire slicing frame pivots, 4 mm overlapping bearings, or links hanging 50-73 mm below the BB shell). Hard packaging gates calibrated to real production bikes preserve creative 3D stacking while guaranteeing buildable mechanisms.",
      "phase": "Phase 4",
      "by": [
        [
          "topology",
          1
        ]
      ],
      "v": [
        [
          "DT-19",
          "Test",
          "Pass",
          [
            "+topology/checkPackaging",
            "+topology/screenCandidate",
            "TopologyTest: dt19PackagingConstraintsA..."
          ],
          5
        ]
      ],
      "o": [
        [
          "SN-2",
          "The same evaluation can be pointed at generated layouts, so a search over pivot positions is judged with the...",
          "stakeholder need"
        ]
      ]
    },
    {
      "id": "REQ-MST-024",
      "t": "Open-ended 8-bar synthesis",
      "s": "Open-ended generative topology synthesis shall support mobility-preserving M = 1 Assur-group graph mutations up to 8-bar linkages (N <= 8, J1 <= 10: dyad addition/pruning, revolute-prismatic joint transmutation, arbitrary body-pair shock mount rewiring, caliper/idler mutation) and an optional M = 1 auxiliary mini-damper/spring across any second distinct pair of linkage bodies, enforcing REQ-MST-023 buildable packaging, penalizing extra bearing/damper complexity in search scoring, tracking canonical graph signatures, and matching Simscape Tier 1 and conservative Tier 2 physics.",
      "rat": "Fixed template parameterization cannot invent unenumerated 6-bar/8-bar link graphs, organic prismatic sliders, or secondary linkage-driven mini-dampers. Assur-group graph mutations with explicit complexity penalties allow alien topologies to compete fairly against simpler 4-bar and 6-bar mechanisms under identical Simscape evaluation.",
      "phase": "Phase 4",
      "by": [
        [
          "dynamics",
          1
        ],
        [
          "search",
          1
        ],
        [
          "shock",
          1
        ],
        [
          "topology",
          1
        ]
      ],
      "v": [
        [
          "DT-20",
          "Test",
          "Pass",
          [
            "+shock/auxForceLaw",
            "+topology/graphInfo",
            "+topology/mutateGraph"
          ],
          7
        ]
      ],
      "o": [
        [
          "SN-2",
          "The same evaluation can be pointed at generated layouts, so a search over pivot positions is judged with the...",
          "stakeholder need"
        ]
      ]
    },
    {
      "id": "REQ-MST-025",
      "t": "Bearing drag and 10-trail atlas",
      "s": "The digital twin shall model cartridge pivot bearing friction (constant lip-seal drag plus load-proportional rolling resistance with smooth zero-stiction regularization in both Tier 0 virtual-work estimation and Simscape Multibody joints, reducing identically to zero when disabled), support expanded multi-regime trail scenarios including high-speed G-out compression bowls (SC-13) and steep technical descents (SC-14) alongside SC-2/3/4/8/10/11/12/M-7, and provide reproducible design-to-performance clustering (standardized PCA, silhouette-validated k-means/hierarchical clusters, design-feature attribution, and riding-discipline decision maps).",
      "rat": "Bearing drag trades off directly against link count and peak bearing load ratio without requiring 3D frame-flexure FEA; expanding the trail battery across chatter, G-outs, jumps, multi-hit drops, steep tech, braking, and climbing separates distinct design-choice clusters quantitatively.",
      "phase": "Phase 4",
      "by": [
        [
          "dynamics",
          1
        ],
        [
          "search",
          1
        ],
        [
          "terrain",
          1
        ],
        [
          "topology",
          1
        ],
        [
          "viz",
          1
        ]
      ],
      "v": [
        [
          "DT-21",
          "Test",
          "Pass",
          [
            "+dynamics/bearingFrictionLaw",
            "+dynamics/buildModel",
            "+topology/solveAnalytical"
          ],
          6
        ],
        [
          "DT-22",
          "Test",
          "Pass",
          [
            "+search/evaluateExpandedBattery",
            "+search/clusterPerformanceAtlas",
            "run_cluster_atlas"
          ],
          4
        ]
      ],
      "o": [
        [
          "SN-1",
          "A reader (engineer, hiring manager, rider) can see how several distinct, real rear suspension layouts behave over...",
          "stakeholder need"
        ],
        [
          "SN-2",
          "The same evaluation can be pointed at generated layouts, so a search over pivot positions is judged with the...",
          "stakeholder need"
        ]
      ]
    },
    {
      "id": "REQ-MST-013",
      "t": "Rider is a live input",
      "s": "Rider mass, center of mass height and fore-aft position, posture, and limb stiffness and damping shall be inputs through a rider definition, never constants in code.",
      "rat": "Study S-2 varies them; a constant in code cannot be varied or audited.",
      "phase": "Phase 1-2",
      "by": [
        [
          "dynamics",
          1
        ],
        [
          "kinematics",
          1
        ],
        [
          "rider",
          1
        ]
      ],
      "v": [
        [
          "DT-12",
          "Test",
          "Pass",
          [
            "RiderTest",
            "DynamicsTest: dt12StaticSagGradeShiftAn..."
          ],
          2
        ],
        [
          "DT-15",
          "Test",
          "Pass",
          [
            "RiderTest: mracAdaptiveLawBoundsPreview...",
            "DynamicsTest: dt15ThreeDofConservativeP...",
            "run_mrac_benchmark"
          ],
          4
        ],
        [
          "V-013",
          "Test",
          "Pass",
          [
            "CurvesTest: argumentsAreChecked",
            "+kinematics/curves"
          ],
          2
        ]
      ],
      "o": [
        [
          "SN-3",
          "A reader can see whether and how much rider position (center of mass height, fore-aft weight distribution, seated...",
          "stakeholder need"
        ]
      ]
    },
    {
      "id": "REQ-MST-017",
      "t": "Hard stops and drop limits",
      "s": "The dynamic shock force law shall include end stops at top-out and at full stroke, rising steeply enough that shock compression cannot pass the stroke by more than a stated small margin in any run, and every contact with the full-stroke stop shall be recorded as a bottom-out event with its time, penetration, peak stop force and energy absorbed by the stop.",
      "rat": "Full stroke is a hard physical limit; when and how hard a setup bottoms out is a headline result (M-4, M-7).",
      "phase": "Phase 2",
      "by": [
        [
          "dynamics",
          1
        ],
        [
          "shock",
          1
        ]
      ],
      "v": [
        [
          "DT-14",
          "Test",
          "Pass",
          [
            "ShockTest: endStopsAndBottomOutEventExt...",
            "DynamicsTest: dt14*, controlledDropRigL...",
            "run_phase2_studies (S-3)"
          ],
          3
        ]
      ],
      "o": [
        [
          "SN-4",
          "A reader can see how much the shock (spring type, progression, damping) changes the outcome on the same linkage...",
          "stakeholder need"
        ]
      ]
    }
  ],
  "snippet": "requirement def <'REQ-MST-023'> REQ_MST_023 {\n    doc /*\n     * Buildable generative topology synthesis shall enforce full-travel rear tire\n     * clearance to fixed frame pivots and shock canister bodies, ground/bottom-bracket\n     * rock-strike clearance, minimum moving-bar length, frame-pivot and BB bearing\n     * clearance, and a peak bearing load ceiling in Tier 0 without imposing artificial\n     * 2D front-triangle or seat-tube dropper exclusion boxes, and shall accept all\n     * four reference production bikes with zero false rejections.\n     */\n    @ReqMeta {\n        status = RequirementStatus::Proposed;\n        source = \"SN-2, Path B Option 2\";\n        rationale = \"Unconstrained kinematic optimization produces unbuildable geometry (rear tire slicing frame pivots, 4 mm overlapping bearings, or links hanging 50-73 mm below the BB shell). Hard packaging gates calibrated to real production bikes preserve creative 3D stacking while guaranteeing buildable mechanisms.\";\n        phase = \"Phase 4\";\n    }\n}\n\nsatisfy requirement req023 : REQ_MST_023 by twin.topology;\n\nverification def <'DT-19'> DT19_BuildablePackagingConstraintsAndProductionParity {\n    doc /* Tier 0 packaging & structural buildability gates accept all 4 reference production bikes and Opt1 Dreadnought V2 with zero false rejections, catch all 6 planted physical interference/load faults with exact FailureCode classification, drive buildable MAP-Elites synthesis, and sustain Tier 2 dynamic Enduro superiority under the human-bandwidth 3-DOF MRAC rider (REQ-MST-023). */\n    @VerifyMeta {\n        method = VerificationMethod::Test;\n        artifact = \"src/+topology/checkPackaging.m; src/+topology/screenCandidate.m; tests/TopologyTest.m::dt19PackagingConstraintsAndProductionParity; studies/run_buildable_topology_synthesis.m; studies/run_buildable_enduro_showdown.m\";\n        lastRun = \"2026-12-30\";\n        result = VerificationResult::Pass;\n        phase = \"Phase 4\";\n        notes = \"5/5 production bikes pass; 6/6 planted collisions caught; 21/21 Tier 1 verified.\";\n    }\n    subject topo : TopologyModule;\n    objective {\n        verify req023;\n    }\n}"
};
