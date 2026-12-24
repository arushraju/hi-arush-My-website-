// PROJECTS AND HOBBIES
// Every project and hobby on the globe is one block below. (Career, Journal and Training are in index.html.)
//
//   section   'projects' or 'hobby'
//   started   year and month. The Time filter and the sorting use it.
//   purpose   one or more of: Research, Software, Games, Curiosity
//   subject   one or more of: CFD, Crowd Dynamics, Quantum Computing, Games, AI, Aerospace, 3D Web
//   sound     optional: a sound file to play while this card is open, e.g. './The_Globe_Media/sounds/chess.mp3'
//   objects   names of the Blender objects that open the card
//
// A new purpose or subject appears in the filters by itself as soon as a project uses it.

export const items = [
  {
    id: "about",
    section: "about",
    title: "Hey there!",
    label: "About me",
    html: "<p>Hi, I’m <b>Arush</b></p><p> <b>Welcome</b> to my website, and <b>Thank you</b> for being here. I’m a graduate researcher and IIT Kanpur alumnus interested in <b>Web Development</b>, <b>Aerospace</b>, and <b>Computational Engineering</b>, with a growing curiosity for <b>Quantum Computing</b> and <b>Game Development</b>. More than anything, I’m just a boy learning his way through life. Here, you’ll find my projects, skills, and hobbies — explore the page, interact with objects, and discover relevant links along the way.</p><p><b>Enjoy exploring.</b></p>",
    objects: [
      "About_me_1",
      "About_me_2",
      "About_me_3",
      "Sphere.003",
      "Cylinder",
      "Cylinder.001"
    ]
  },
  {
    id: "crowd",
    section: "projects",
    title: "Crowd Dynamics",
    started: "2025-12",
    purpose: [
      "Research"
    ],
    subject: [
      "CFD",
      "Crowd Dynamics"
    ],
    html: "<p>This is my first undergraduate project, an attempt to simulate Hughes’ pedestrian flow using the <b>Finite Difference Method</b> in <b>MATLAB</b>; the project is still ongoing, and the GitHub page explaining it is provided below.</p>",
    link: "https://arushraju.github.io/Crowd-Dynamics/",
    image: "./The_Globe_Media/CrowdDynamics.jpg",
    objects: [
      "Crowd_Dynamics"
    ]
  },
  {
    id: "closefoam",
    section: "projects",
    title: "CloseFOAM",
    started: "2025-12",
    purpose: [
      "Research",
      "Software"
    ],
    subject: [
      "CFD"
    ],
    html: "<p>This project is an attempt to develop software for solving fluid simulation problems using the <b>Finite Difference Method</b>, specifically the <b>Marker-and-Cell (MAC) scheme</b>, implemented entirely in <b>C</b>, with a distinctive feature being the use of <b>OpenCV</b> to accept an image as input for defining the simulation domain instead of a traditional CAD model, and the GitHub page explaining the project is provided below.</p>",
    link: "https://arushraju.github.io/CloseFOAM/",
    image: "./The_Globe_Media/CloseFOAM.png",
    objects: [
      "CloseFOAM"
    ]
  },
  {
    id: "pinn",
    section: "projects",
    title: "Görtler’s Boundary Layer using PINN",
    label: "Boundary layer PINN",
    started: "2025-09",
    purpose: [
      "Research"
    ],
    subject: [
      "CFD",
      "AI"
    ],
    html: "<p>Here I solved <b>Görtler’s transformation</b> using a <b>Physics-Informed Neural Network</b>, implemented in <b>Python</b> with <b>DeepXDE</b>, and the GitHub repository is linked below.</p>",
    link: "https://github.com/arushraju/AE646",
    linkText: "Open on GitHub",
    image: "./The_Globe_Media/PINN.png",
    objects: [
      "PINN_1",
      "PINN_2",
      "PINN_3",
      "PINN_4",
      "PINN_5",
      "PINN_6",
      "PINN_7",
      "PINN_8",
      "PINN_9",
      "PINN_10",
      "Cylinder_1",
      "Cylinder_2",
      "Cylinder_3",
      "Cylinder_4",
      "Cylinder_5",
      "Cylinder_6",
      "Cylinder_7",
      "Cylinder_8",
      "Cylinder_9",
      "Cylinder_10",
      "Cylinder_11",
      "Cylinder_12",
      "Cylinder_13",
      "Cylinder_14",
      "Cylinder_15",
      "Cylinder_16",
      "Cylinder_17",
      "Cylinder_18",
      "Cylinder_19",
      "Cylinder_20"
    ]
  },
  {
    id: "aircraft",
    section: "projects",
    title: "AE463 Project",
    started: "2026-01",
    purpose: [
      "Research"
    ],
    subject: [
      "Aerospace"
    ],
    html: "<p>This is a group project from an Aeromodelling course in which we were tasked with designing an aircraft; we developed a twin-fuselage design, and a downloadable report corresponding to this project is provided below.</p>",
    link: "./The_Globe_Media/AE463_Report.pdf",
    linkText: "Open the report",
    image: "./The_Globe_Media/AE463_Pop_up_Image.jpg",
    objects: [
      "AircraftProject",
      "Propellor_1",
      "Propellor_2"
    ]
  },
  {
    id: "quantum",
    section: "projects",
    title: "Tic Tac Toe with Feynman",
    started: "2025-12",
    purpose: [
      "Curiosity",
      "Games"
    ],
    subject: [
      "Quantum Computing",
      "Games"
    ],
    html: "<p>This project implements a Tic-Tac-Toe solver using <b>Qiskit</b>, a quantum programming library in Python, applying <b>Grover’s algorithm</b> to identify the optimal move for a given board state; while the problem is computationally trivial and quantum methods are not more efficient than classical ones, the project serves as an exploration of applying quantum algorithms to game logic, and the GitHub link is provided below.</p>",
    link: "https://arushraju.github.io/Tic-Tac-Toe-with-Feynman/",
    image: "./The_Globe_Media/QC_TicTacToe_Wallpaper.jpeg",
    objects: [
      "TicTacToe_Project_1",
      "TicTacToe_Project_2",
      "TicTacToe_Project_3",
      "TicTacToe_Project_4",
      "TicTacToe_Project_5"
    ]
  },
  {
    id: "cube-solver",
    section: "projects",
    title: "NNN Rubik’s Cube Solver",
    started: "2025-12",
    purpose: [
      "Software",
      "Curiosity"
    ],
    subject: [
      "Games"
    ],
    html: "<p>This is my first full-stack project, where I developed the core algorithm in <b>C++</b>, designed the frontend using <b>JavaScript</b>, implemented the backend with <b>Node.js</b>, and deployed a fully functional Rubik’s Cube solver website; the algorithm can solve Rubik’s cubes of any dimension (not limited to 3×3), and the website is not yet responsive due to the need to display higher-dimensional cubes, with the link to the website provided below.</p>",
    link: "https://not-necessarily-normal-rubiks-cube-solver.onrender.com/",
    image: "./The_Globe_Media/NNNSolver.png",
    objects: [
      "RubiksCubeWebsite_1",
      "RubiksCubeWebsite_2"
    ]
  },
  {
    id: "laser-chess",
    section: "projects",
    title: "Prism's Gambit",
    started: "2025-12",
    purpose: [
      "Games",
      "Software"
    ],
    subject: [
      "Games",
      "AI"
    ],
    html: "<p>This is my second full-stack project, where I built the core algorithm in <b>C++</b>, designed the frontend using <b>JavaScript</b>, implemented the backend with <b>Node.js</b>, and deployed a fully functional Laser Chess website; the engine depth can practically go up to 5, and the link to the website is provided below.</p>",
    link: "https://prisms-gambit.onrender.com/",
    image: "./The_Globe_Media/PrismGambit.png",
    objects: [
      "Laser_Chess_Website_1",
      "Laser_Chess_Website_2.001",
      "Laser_Chess_Website_3",
      "Laser_Chess_Website_4"
    ]
  },
  {
    id: "red-shelf",
    section: "projects",
    title: "Red Shelf",
    started: "2026-01",
    purpose: [
      "Software"
    ],
    subject: [
      "3D Web"
    ],
    html: "<p>This project is a <u>3D Library Catalog</u> that helps users quickly find the correct bookshelf by entering a <u>Book ID</u>. The entire library model is created in <b>Blender</b>, while the interactive web graphics are built using <b>Three.js</b>. What makes this project special is that it is my <u>first Three.js project that also includes a backend</u>. The website uses the <u>college’s official API</u> to fetch book data and is designed to be <u>integrated directly into the college’s website</u>.</p><p>The link to the website is provided below.</p>",
    link: "https://red-shelf.vercel.app/",
    image: "./The_Globe_Media/Red_Shelf.png",
    objects: [
      "RedShelf"
    ]
  },
  {
    id: "world",
    section: "projects",
    title: "Arush's World",
    started: "2025-12",
    purpose: [
      "Software",
      "Curiosity"
    ],
    subject: [
      "3D Web"
    ],
    html: "<p>This project uses <b>Three.js</b> and <b>Blender</b> to build a large-scale immersive world showcasing my major and minor projects; due to its scale, the website does not support touchscreen devices, and for the best experience, I recommend using a desktop or laptop with dedicated graphics support.</p><p>I’ve also created a walkthrough video of the website, which you can watch <a href=\"https://youtu.be/AdNtfu5lp4s?si=aMQ9R6WwgSWLmpR3\" target=\"_blank\" rel=\"noopener\">here</a>.</p>",
    link: "https://walkthrougharush.vercel.app/",
    image: "./The_Globe_Media/ArushsWorld.png",
    objects: [
      "Three"
    ]
  },
  {
    id: "cubing",
    section: "hobby",
    title: "Speed Cubing!",
    html: "<p>The Rubik’s Cube is an integral part of my body.</p>",
    objects: [
      "Speed_Cubing_Hobbies"
    ]
  },
  {
    id: "chess",
    section: "hobby",
    title: "Chess!",
    html: "<p>I like playing <b>chess</b>, and below is my <u>chess.com profile</u>. Feel free to join me, and we can learn and enjoy the game together. I’ve often thought about <u>why I like this game</u> so much and have struggled to find a completely satisfactory answer. If you’d like to share your thoughts, you can help me by <u>emailing me</u> what you think makes chess so addictive.</p>",
    link: "https://www.chess.com/member/arushification",
    linkText: "Open my chess.com profile",
    objects: [
      "Chess_Hobbies"
    ]
  },
  {
    id: "books",
    section: "hobby",
    title: "Books!",
    html: "<p>I like reading books and some of my recommendations are </p><ul><li>The courage to be Disliked</li><li>Atomic Habits</li><li>The subtle art of not giving a F*ck</li><li>Ikigai</li><li>The Psychology of Money</li></ul>",
    objects: [
      "Books_Hobbies"
    ]
  },
  {
    id: "animation",
    section: "hobby",
    title: "Animation",
    html: "<p>I also enjoy creating animations, and animation is what originally led me to learn <b>Blender</b>. It has been around <u>three years</u> since I started learning Blender, and all of my previous Blender projects are available in a <u>GitHub repository</u>, linked below.</p><p>Driven by my curiosity about <u>game development</u>, I also have some experience in <b>Unity game engine</b>.</p>",
    link: "https://github.com/arushraju",
    linkText: "Open my GitHub",
    objects: [
      "Animation_Hobbies"
    ]
  },
  {
    id: "movies",
    section: "hobby",
    title: "Movies!",
    html: "<p>One of my hobbies is watching movies, and I created this website to showcase a collection of films that I personally enjoyed. The website is designed as a fun and immersive experience, and it includes <u>background music</u> while browsing. Please note that the website is <u>not responsive yet</u> and <u>may not function properly on mobile phones</u> for now.</p>",
    link: "https://arushraju.github.io/Arushs-Movies/",
    image: "./The_Globe_Media/Movies_Colllage.webp",
    objects: [
      "Movies_Hobbies"
    ]
  }
];
