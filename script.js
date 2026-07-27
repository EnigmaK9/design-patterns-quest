/* ============================================================
   Design Patterns Quest — Game Engine
   ============================================================ */

// ─── GAME STATE ────────────────────────────────────────────
const STATE = {
  playerName: '',
  xp: parseInt(localStorage.getItem('dpq_xp')) || 0,
  totalCorrect: parseInt(localStorage.getItem('dpq_correct')) || 0,
  totalWrong: parseInt(localStorage.getItem('dpq_wrong')) || 0,
  totalAnswered: parseInt(localStorage.getItem('dpq_answered')) || 0,
  bestStreak: parseInt(localStorage.getItem('dpq_bestStreak')) || 0,
  currentStreak: 0,
  quizzesCompleted: parseInt(localStorage.getItem('dpq_quizzes')) || 0,
  earnedBadges: JSON.parse(localStorage.getItem('dpq_badges')) || [],
  // transient
  quizQuestions: [],
  quizIndex: 0,
  quizScore: 0,
  quizStreak: 0,
  quizBestStreak: 0,
  timerSeconds: 0,
  timerInterval: null,
  quizTimeLimit: 30,
};

function saveState() {
  const keys = ['xp', 'totalCorrect', 'totalWrong', 'totalAnswered', 'bestStreak', 'quizzesCompleted', 'earnedBadges'];
  keys.forEach(k => localStorage.setItem('dpq_' + k, JSON.stringify(STATE[k])));
}

function level() { return Math.floor(Math.sqrt(STATE.xp / 100)) + 1; }
function xpForLevel(n) { return (n - 1) * (n - 1) * 100; }
function xpToNext() { return xpForLevel(level() + 1) - STATE.xp; }
function xpProgress() { return ((STATE.xp - xpForLevel(level())) / (xpForLevel(level() + 1) - xpForLevel(level()))) * 100; }

// ─── BADGE DEFINITIONS ─────────────────────────────────────
const BADGES = [
  { id:'first-blood', name:'First Blood', icon:'fa-solid fa-droplet', desc:'Responde tu primera pregunta correctamente', check: s => s.totalCorrect >= 1 },
  { id:'streak3', name:'En Racha', icon:'fa-solid fa-fire', desc:'Responde 3 preguntas seguidas bien', check: s => s.bestStreak >= 3 },
  { id:'streak5', name:'On Fire', icon:'fa-solid fa-fire-flame-curved', desc:'Responde 5 preguntas seguidas bien', check: s => s.bestStreak >= 5 },
  { id:'streak10', name:'Imparable', icon:'fa-solid fa-bolt', desc:'Responde 10 preguntas seguidas bien', check: s => s.bestStreak >= 10 },
  { id:'quiz10', name:'Aspirante', icon:'fa-solid fa-graduation-cap', desc:'Completa un quiz de 10 preguntas con +80%', check: (s,ctx) => ctx && ctx.total >= 10 && ctx.pct >= 80 },
  { id:'quiz20', name:'Arquitecto Junior', icon:'fa-solid fa-building', desc:'Completa un quiz de 20 preguntas con +75%', check: (s,ctx) => ctx && ctx.total >= 20 && ctx.pct >= 75 },
  { id:'quiz50', name:'Maestro de Patrones', icon:'fa-solid fa-crown', desc:'Completa el quiz exhaustivo de 50 preguntas con +70%', check: (s,ctx) => ctx && ctx.total >= 50 && ctx.pct >= 70 },
  { id:'speed', name:'Velocista', icon:'fa-solid fa-stopwatch', desc:'Responde bien en menos de 5 segundos', check: (s,ctx) => ctx && ctx.speedBonus },
  { id:'perfect', name:'Partida Perfecta', icon:'fa-solid fa-star', desc:'Completa un quiz con 100% de aciertos (mín. 10 preguntas)', check: (s,ctx) => ctx && ctx.total >= 10 && ctx.pct === 100 },
  { id:'level5', name:'Nivel 5', icon:'fa-solid fa-arrow-up', desc:'Alcanza el nivel 5', check: s => level() >= 5 },
  { id:'level10', name:'Nivel 10', icon:'fa-solid fa-arrow-trend-up', desc:'Alcanza el nivel 10', check: s => level() >= 10 },
  { id:'level20', name:'Leyenda', icon:'fa-solid fa-rocket', desc:'Alcanza el nivel 20', check: s => level() >= 20 },
  { id:'answered50', name:'50 Respuestas', icon:'fa-solid fa-check-double', desc:'Responde 50 preguntas en total', check: s => s.totalAnswered >= 50 },
  { id:'answered100', name:'Centenario', icon:'fa-solid fa-100', desc:'Responde 100 preguntas en total', check: s => s.totalAnswered >= 100 },
  { id:'allCreational', name:'Creador', icon:'fa-solid fa-hammer', desc:'Responde 10 preguntas de patrones creacionales correctamente', check: s => (s._catCorrect||{})['creational'] >= 10 },
  { id:'allStructural', name:'Constructor de Puentes', icon:'fa-solid fa-puzzle-piece', desc:'Responde 10 preguntas de patrones estructurales correctamente', check: s => (s._catCorrect||{})['structural'] >= 10 },
  { id:'allBehavioral', name:'Mente Colmena', icon:'fa-solid fa-network-wired', desc:'Responde 10 preguntas de patrones de comportamiento correctamente', check: s => (s._catCorrect||{})['behavioral'] >= 10 },
];

// ─── STUDY CONTENT ─────────────────────────────────────────
const STUDY = [
  { id:'intro', title:'Introducción a los Patrones de Diseño', content: `
<h2>¿Qué son los Patrones de Diseño?</h2>
<p>Un <strong>patrón de diseño</strong> es una solución probada y reusable para un problema recurrente en el diseño de software. No son código terminado que copias y pegas, sino <strong>plantillas conceptuales</strong> que describes cómo resolver una familia de problemas en un contexto dado.</p>

<p>Los patrones capturan la experiencia colectiva de miles de desarrolladores. Cuando enfrentas un problema que «huele» a algo que ya has visto antes, probablemente existe un patrón para ello.</p>

<h3>Origen: De la Arquitectura al Software</h3>
<p>El concepto viene del arquitecto <strong>Christopher Alexander</strong>, quien en 1977 publicó <em>A Pattern Language</em>, catalogando 253 patrones para diseñar ciudades, edificios y espacios habitables. Cada patrón describía un problema, su contexto, y una solución nuclear.</p>

<p>En 1994, <strong>Erich Gamma, Richard Helm, Ralph Johnson y John Vlissides</strong> —conocidos como el <strong>Gang of Four (GoF)</strong>— publicaron <em>Design Patterns: Elements of Reusable Object-Oriented Software</em>, adaptando la idea de Alexander al diseño de software orientado a objetos. Catalogaron 23 patrones, organizados en tres categorías.</p>

<h3>Las Tres Categorías GoF</h3>
<ul>
  <li><strong>Creacionales (5):</strong> Abstraen el proceso de instanciación de objetos. Hacen el sistema independiente de cómo se crean, componen y representan sus objetos.</li>
  <li><strong>Estructurales (7):</strong> Describen cómo componer clases y objetos para formar estructuras más grandes. Usan herencia para componer interfaces e implementaciones, y composición para ensamblar objetos.</li>
  <li><strong>De Comportamiento (11):</strong> Describen algoritmos y la asignación de responsabilidades entre objetos. Se enfocan en la comunicación entre objetos y cómo fluye el control.</li>
</ul>

<h3>¿Por qué aprender patrones?</h3>
<ul>
  <li><strong>Vocabulario compartido:</strong> Decir «esto es un Observer» comunica la estructura completa del diseño en dos palabras.</li>
  <li><strong>Soluciones validadas:</strong> No reinventas la rueda; usas soluciones que han sido refinadas durante décadas.</li>
  <li><strong>Código mantenible:</strong> Los patrones promueven bajo acoplamiento, alta cohesión, y código que es más fácil de extender y mantener.</li>
  <li><strong>Entrevistas técnicas:</strong> Son un tema central en entrevistas de diseño de sistemas y arquitectura de software.</li>
</ul>

<h3>Anti-Patrones: Cuando los Patrones Hacen Daño</h3>
<p>Un error común es la <strong>patronitis</strong>: aplicar patrones por todas partes sin necesidad real. Un patrón mal aplicado añade complejidad innecesaria. Pregúntate siempre: ¿este patrón resuelve un problema que realmente tengo, o solo estoy presumiendo que sé patrones?</p>

<p>Algunos anti-patrones clásicos:</p>
<ul>
  <li><strong>God Object:</strong> Una clase que sabe demasiado y hace demasiado.</li>
  <li><strong>Spaghetti Code:</strong> Código sin estructura, flujo de control enredado.</li>
  <li><strong>Golden Hammer:</strong> Usar el mismo patrón para todo porque es el que conoces.</li>
  <li><strong>Singleton Overuse:</strong> Usar Singleton como variable global glorificada, creando estado mutable compartido difícil de testear.</li>
  <li><strong>Premature Abstraction:</strong> Crear abstracciones antes de tener suficientes ejemplos concretos. «Duplication is cheaper than the wrong abstraction» — Sandi Metz.</li>
</ul>
`},

  { id:'creational-overview', title:'Patrones Creacionales — Visión General', content: `
<h2>Patrones Creacionales</h2>
<p>Los patrones creacionales abstraen el proceso de <strong>creación de instancias</strong>. En lugar de hacer <code>new Clase()</code> directamente, delegas la creación a una fábrica, un builder, o un prototipo. Esto desacopla el código cliente de las clases concretas que necesita usar.</p>

<h3>Los 5 Patrones Creacionales del GoF</h3>
<ol>
  <li><strong>Singleton</strong> — Una clase con una única instancia global.</li>
  <li><strong>Factory Method</strong> — Una interfaz para crear un objeto, pero las subclases deciden qué clase instanciar.</li>
  <li><strong>Abstract Factory</strong> — Una interfaz para crear familias de objetos relacionados sin especificar sus clases concretas.</li>
  <li><strong>Builder</strong> — Construye objetos complejos paso a paso, separando la construcción de la representación.</li>
  <li><strong>Prototype</strong> — Crea nuevos objetos copiando (clonando) un objeto prototípico existente.</li>
</ol>
`},

  { id:'singleton', title:'Singleton', content: `
<h2>Singleton</h2>
<div class="pattern-card">
  <h4>Singleton <span class="tag tag-creational">Creacional</span></h4>
  <p><strong>Propósito:</strong> Garantizar que una clase tenga exactamente <strong>una única instancia</strong> y proporcionar un punto de acceso global a ella.</p>
  <p><strong>Motivación:</strong> Algunos recursos deben ser únicos: una conexión a base de datos, un logger, un gestor de configuración, un caché. Tener múltiples instancias causaría inconsistencias o consumo excesivo de recursos.</p>
</div>

<h3>Estructura</h3>
<ul>
  <li>Constructor <strong>privado</strong> (o no accesible desde fuera)</li>
  <li>Método estático <code>getInstance()</code> que devuelve la instancia única</li>
  <li>La instancia se crea de forma <strong>lazy</strong> (la primera vez que se pide) o <strong>eager</strong> (al cargar la clase)</li>
</ul>

<pre><code>// Singleton en JavaScript moderno — usando módulos ES
// db.js — el módulo en sí actúa como singleton
let instance = null;

class Database {
  constructor() {
    if (instance) return instance;
    this.connection = this._connect();
    instance = this;
  }
  _connect() { /* conexión real */ }
  query(sql) { /* ... */ }
}

export default new Database();
// Cada import recibe la misma instancia</code></pre>

<pre><code>// Singleton clásico con getInstance()
class ConfigManager {
  static #instance = null;

  constructor() {
    if (ConfigManager.#instance) return ConfigManager.#instance;
    this.settings = {};
    ConfigManager.#instance = this;
  }

  static getInstance() {
    if (!ConfigManager.#instance) new ConfigManager();
    return ConfigManager.#instance;
  }
}</code></pre>

<h3>Cuándo usarlo</h3>
<ul>
  <li>Cuando exactamente una instancia de una clase debe existir</li>
  <li>Cuando esa instancia debe ser accesible desde cualquier parte del sistema</li>
  <li>Ejemplos: logger, configuración, pool de conexiones, caché</li>
</ul>

<h3>Críticas y Precauciones</h3>
<ul>
  <li>Esencialmente es un <strong>estado global mutable</strong> — dificulta el testing unitario</li>
  <li>Rompe el Principio de Responsabilidad Única (la clase controla su propio ciclo de vida además de su función)</li>
  <li>En JavaScript, un simple objeto exportado (<code>export default {}</code>) o un módulo ES a menudo es suficiente sin necesidad de la ceremonia del Singleton</li>
  <li>Usa <strong>Inyección de Dependencias</strong> como alternativa: pasas la dependencia en lugar de que la clase la busque globalmente</li>
</ul>
`},

  { id:'factory-method', title:'Factory Method', content: `
<h2>Factory Method</h2>
<div class="pattern-card">
  <h4>Factory Method <span class="tag tag-creational">Creacional</span></h4>
  <p><strong>Propósito:</strong> Definir una interfaz para crear un objeto, pero dejar que las <strong>subclases decidan qué clase instanciar</strong>. El Factory Method permite que una clase difiera la instanciación a las subclases.</p>
</div>

<h3>El Problema</h3>
<p>Imagina un framework de UI que debe crear botones. El framework no sabe qué tipo de botón crear (Windows, Linux, macOS) — eso depende de la plataforma donde se ejecute. Si pones <code>new WindowsButton()</code> directamente, acoplas el framework a Windows.</p>

<h3>La Solución</h3>
<p>El framework define un método abstracto <code>createButton()</code> — el <strong>factory method</strong>. Cada subclase concreta (WindowsDialog, LinuxDialog) implementa este método y devuelve el botón apropiado. El código del framework llama a <code>createButton()</code> sin saber qué tipo concreto recibe.</p>

<pre><code>// Factory Method en JavaScript
// Creador abstracto
class Dialog {
  // El factory method — las subclases lo implementan
  createButton() { throw new Error('Abstract: implementar en subclase'); }

  render() {
    // Usa el factory method sin saber la clase concreta
    const button = this.createButton();
    button.onClick(this.closeDialog.bind(this));
    button.render();
  }
  closeDialog() { /* lógica común */ }
}

// Creadores concretos
class WindowsDialog extends Dialog {
  createButton() { return new WindowsButton(); }
}
class MacDialog extends Dialog {
  createButton() { return new MacButton(); }
}

// Uso
const dialog = new WindowsDialog();
dialog.render(); // crea y renderiza WindowsButton sin que Dialog lo sepa</code></pre>

<h3>Diferencia con Simple Factory</h3>
<p>Una <strong>Simple Factory</strong> (o Factory Function) es solo una función que crea objetos con un switch/if. No es un patrón GoF oficial, pero es muy común:</p>
<pre><code>function createVehicle(type) {
  switch(type) {
    case 'car': return new Car();
    case 'truck': return new Truck();
    default: throw new Error('Unknown type');
  }
}</code></pre>
<p>El Factory Method usa <strong>herencia</strong> y deja la decisión a las subclases; la Simple Factory usa <strong>lógica condicional</strong> en una única función.</p>
`},

  { id:'abstract-factory', title:'Abstract Factory', content: `
<h2>Abstract Factory</h2>
<div class="pattern-card">
  <h4>Abstract Factory <span class="tag tag-creational">Creacional</span></h4>
  <p><strong>Propósito:</strong> Proporcionar una interfaz para crear <strong>familias de objetos relacionados</strong> sin especificar sus clases concretas.</p>
</div>

<h3>El Problema</h3>
<p>Tu aplicación de muebles necesita crear conjuntos de productos que combinen entre sí: silla, mesa, sofá. Hay variantes: Moderno, Victoriano, ArtDeco. No quieres que un cliente pida una silla Moderna y una mesa Victoriana — deben ser de la misma familia.</p>

<h3>La Solución</h3>
<p>Defines una <strong>Abstract Factory</strong> con métodos para cada producto (createChair, createTable, createSofa). Cada variante (ModernFurnitureFactory, VictorianFurnitureFactory) implementa la interfaz produciendo objetos de su familia.</p>

<pre><code>// Abstract Factory
class UIFactory {
  createButton() { throw new Error('Abstract'); }
  createCheckbox() { throw new Error('Abstract'); }
}

// Fábricas concretas
class WindowsUIFactory extends UIFactory {
  createButton() { return new WindowsButton(); }
  createCheckbox() { return new WindowsCheckbox(); }
}
class MacUIFactory extends UIFactory {
  createButton() { return new MacButton(); }
  createCheckbox() { return new MacCheckbox(); }
}

// Cliente — recibe una factory y no sabe qué variante es
function buildUI(factory) {
  const btn = factory.createButton();
  const cb = factory.createCheckbox();
  btn.render();
  cb.render();
  // Ambos son de la misma familia garantizado
}

buildUI(new MacUIFactory());</code></pre>

<h3>Abstract Factory vs Factory Method</h3>
<ul>
  <li><strong>Factory Method</strong>: un solo método, usa herencia. Una clase difiere la creación a sus subclases.</li>
  <li><strong>Abstract Factory</strong>: múltiples métodos (familia de productos), usa <strong>composición</strong>. Pasas la factory concreta al cliente.</li>
  <li>Regla práctica: Abstract Factory crea <strong>familias</strong>; Factory Method crea <strong>un producto</strong>.</li>
  <li>A menudo Abstract Factory <strong>se implementa usando Factory Methods</strong> — cada método de la factory abstracta es un Factory Method.</li>
</ul>
`},

  { id:'builder', title:'Builder', content: `
<h2>Builder</h2>
<div class="pattern-card">
  <h4>Builder <span class="tag tag-creational">Creacional</span></h4>
  <p><strong>Propósito:</strong> Separar la construcción de un objeto complejo de su <strong>representación</strong>, permitiendo que el mismo proceso de construcción cree diferentes representaciones.</p>
</div>

<h3>El Problema</h3>
<p>Un objeto con muchos parámetros opcionales (digamos, una Pizza con 15 ingredientes posibles). Usar un constructor telescópico — <code>new Pizza(tamaño, masa, queso, pepperoni, champiñones, aceitunas, ...)</code> — es ilegible y propenso a errores. Pasar un objeto de configuración ayuda, pero no resuelve la validación paso a paso.</p>

<h3>La Solución</h3>
<p>El Builder recibe los ingredientes paso a paso mediante métodos fluidos (encadenables) y solo cuando todo está listo, <code>build()</code> construye el objeto final. Esto permite validación intermedia y una interfaz expresiva.</p>

<pre><code>class Pizza {
  constructor(builder) {
    this.size = builder.size;
    this.crust = builder.crust;
    this.cheese = builder.cheese;
    this.toppings = [...builder.toppings];
  }
}

class PizzaBuilder {
  constructor() { this.toppings = []; }
  setSize(s)   { this.size = s; return this; }
  setCrust(c)  { this.crust = c; return this; }
  setCheese(c) { this.cheese = c; return this; }
  addTopping(t){ this.toppings.push(t); return this; }
  build() {
    if (!this.size) throw new Error('Size required');
    return new Pizza(this);
  }
}

const pizza = new PizzaBuilder()
  .setSize('large')
  .setCrust('thin')
  .setCheese('mozzarella')
  .addTopping('pepperoni')
  .addTopping('mushrooms')
  .build();</code></pre>

<h3>Builder vs Abstract Factory</h3>
<ul>
  <li>Builder construye un objeto complejo <strong>paso a paso</strong>; Abstract Factory devuelve el objeto <strong>de inmediato</strong></li>
  <li>Builder devuelve el producto al final (<code>build()</code>); Abstract Factory devuelve el producto directamente</li>
  <li>Builder se enfoca en <strong>cómo</strong> se construye un objeto; Abstract Factory en <strong>qué</strong> familia de objetos se crea</li>
</ul>
`},

  { id:'prototype', title:'Prototype', content: `
<h2>Prototype</h2>
<div class="pattern-card">
  <h4>Prototype <span class="tag tag-creational">Creacional</span></h4>
  <p><strong>Propósito:</strong> Crear nuevos objetos <strong>copiando (clonando)</strong> una instancia prototípica existente, en lugar de instanciar una clase desde cero.</p>
</div>

<h3>El Problema</h3>
<p>Crear un objeto puede ser costoso (muchas consultas a DB, procesamiento pesado). O necesitas crear objetos que son ligeras variaciones de una configuración base. Instanciar desde cero cada vez es ineficiente.</p>

<h3>La Solución</h3>
<p>Tienes un objeto <strong>prototipo</strong> ya inicializado. Para crear objetos nuevos, lo <strong>clonas</strong>. JavaScript tiene soporte nativo con <code>Object.create()</code> y <code>structuredClone()</code>.</p>

<pre><code>// Prototype en JavaScript
const carPrototype = {
  wheels: 4,
  engine: 'V6',
  features: ['AC', 'Bluetooth'],
  clone() {
    // Shallow clone — para deep clone usa structuredClone
    return Object.create(this);
  }
};

const car1 = carPrototype.clone();
car1.color = 'red';

const car2 = carPrototype.clone();
car2.color = 'blue';
car2.features = [...car2.features, 'Sunroof'];</code></pre>

<pre><code>// Prototype Registry — catálogo de prototipos preconfigurados
class PrototypeRegistry {
  #items = new Map();
  register(key, prototype) { this.#items.set(key, prototype); }
  unregister(key) { this.#items.delete(key); }
  clone(key) {
    return structuredClone(this.#items.get(key));
  }
}</code></pre>

<h3>Prototype en JavaScript</h3>
<p>JavaScript es un lenguaje <strong>basado en prototipos</strong>. La herencia en JS no es basada en clases (aunque la sintaxis <code>class</code> lo oculte) sino en delegación de prototipos. Cada objeto tiene un prototipo interno (<code>[[Prototype]]</code>), y JS busca propiedades a lo largo de la cadena de prototipos hasta encontrarlas o llegar a <code>null</code>.</p>
`},

  { id:'structural-overview', title:'Patrones Estructurales — Visión General', content: `
<h2>Patrones Estructurales</h2>
<p>Los patrones estructurales describen cómo <strong>componer clases y objetos</strong> para formar estructuras más grandes, manteniéndolas flexibles y eficientes.</p>

<h3>Los 7 Patrones Estructurales del GoF</h3>
<ol>
  <li><strong>Adapter (Wrapper)</strong> — Convierte la interfaz de una clase en otra que el cliente espera.</li>
  <li><strong>Bridge</strong> — Separa una abstracción de su implementación para que ambas puedan variar independientemente.</li>
  <li><strong>Composite</strong> — Compone objetos en estructuras de árbol (parte-todo). Permite tratar objetos individuales y composiciones de forma uniforme.</li>
  <li><strong>Decorator</strong> — Añade responsabilidades a objetos dinámicamente. Alternativa flexible a la herencia.</li>
  <li><strong>Facade</strong> — Proporciona una interfaz simplificada a un subsistema complejo.</li>
  <li><strong>Flyweight</strong> — Comparte eficientemente objetos de grano fino que se usan en grandes cantidades.</li>
  <li><strong>Proxy</strong> — Proporciona un sustituto o placeholder de otro objeto para controlar el acceso a él.</li>
</ol>
`},

  { id:'adapter', title:'Adapter', content: `
<h2>Adapter</h2>
<div class="pattern-card">
  <h4>Adapter (Wrapper) <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Convertir la <strong>interfaz</strong> de una clase en otra interfaz que el cliente espera. Permite que clases con interfaces incompatibles trabajen juntas.</p>
</div>

<h3>Analogía</h3>
<p>Un adaptador de enchufe cuando viajas al extranjero: el voltaje y la forma del enchufe son diferentes, pero el adaptador hace que tu cargador funcione sin modificar ni el enchufe ni el cargador.</p>

<pre><code>// Sistema legacy que queremos usar
class LegacyRectangle {
  draw(x, y, w, h) { /* dibuja rectángulo desde (x,y) con ancho w y alto h */ }
}

// Nueva interfaz que nuestra app espera
class Shape {
  area() { throw new Error('Abstract'); }
}

// Adapter — convierte la interfaz legacy a la nueva
class RectangleAdapter extends Shape {
  constructor(x, y, width, height) {
    super();
    this.legacy = new LegacyRectangle();
    this.x = x; this.y = y;
    this.width = width; this.height = height;
  }
  area() { return this.width * this.height; }
  draw() { this.legacy.draw(this.x, this.y, this.width, this.height); }
}</code></pre>

<h3>Adapter vs Bridge vs Decorator</h3>
<ul>
  <li><strong>Adapter:</strong> Cambia la interfaz de algo que ya existe para que encaje. Motivación: <em>incompatibilidad</em>.</li>
  <li><strong>Bridge:</strong> Separa abstracción de implementación desde el diseño. Motivación: <em>ambas dimensiones deben variar independientemente</em>.</li>
  <li><strong>Decorator:</strong> Añade comportamiento sin cambiar la interfaz. Motivación: <em>extensión dinámica</em>.</li>
</ul>
`},

  { id:'bridge', title:'Bridge', content: `
<h2>Bridge</h2>
<div class="pattern-card">
  <h4>Bridge <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Separar una <strong>abstracción</strong> de su <strong>implementación</strong> para que ambas puedan evolucionar y variar independientemente.</p>
</div>

<h3>El Problema</h3>
<p>Tienes una jerarquía de Formas (Círculo, Cuadrado) que quieres dibujar de diferentes maneras (Vector, Ráster). Si haces VectorCircle, RasterCircle, VectorSquare, RasterSquare, cada nueva forma o motor de renderizado duplica las combinaciones — explosión combinatoria de clases (M formas × N implementaciones = M×N clases).</p>

<h3>La Solución</h3>
<p>Separas la jerarquía en dos dimensiones ortogonales unidas por un <strong>puente</strong> (bridge). La abstracción (Shape) tiene una referencia a la implementación (Renderer), y delega el trabajo real a través del puente.</p>

<pre><code>// Implementación — varía independientemente
class Renderer {
  renderCircle(radius) { throw new Error('Abstract'); }
}
class VectorRenderer extends Renderer {
  renderCircle(r) { return \`Círculo vectorial radio \${r}\`; }
}
class RasterRenderer extends Renderer {
  renderCircle(r) { return \`Círculo ráster radio \${r}\`; }
}

// Abstracción — varía independientemente
class Shape {
  constructor(renderer) { this.renderer = renderer; } // ← el puente
}
class Circle extends Shape {
  constructor(renderer, radius) { super(renderer); this.radius = radius; }
  draw() { return this.renderer.renderCircle(this.radius); }
}

// Uso
const vCircle = new Circle(new VectorRenderer(), 5);
vCircle.draw(); // "Círculo vectorial radio 5"</code></pre>

<h3>Bridge vs Strategy</h3>
<p>Bridge es estructural (separa abstracción de implementación en el <strong>diseño</strong>); Strategy es de comportamiento (permite cambiar el <strong>algoritmo</strong> en tiempo de ejecución). La estructura es similar — composición con una interfaz — pero la intención es diferente.</p>
`},

  { id:'composite', title:'Composite', content: `
<h2>Composite</h2>
<div class="pattern-card">
  <h4>Composite <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Componer objetos en <strong>estructuras de árbol</strong> para representar jerarquías parte-todo. Permite que los clientes traten objetos individuales (hojas) y composiciones de objetos (ramas) de manera <strong>uniforme</strong>.</p>
</div>

<h3>Analogía</h3>
<p>El sistema de archivos: un archivo es una hoja, un directorio es un composite que contiene archivos y otros directorios. Ambos (archivo y directorio) comparten operaciones como <code>getSize()</code> — en un archivo devuelve su tamaño, en un directorio devuelve la suma de los tamaños de sus hijos recursivamente.</p>

<pre><code>// Componente común
class FileSystemNode {
  getSize() { throw new Error('Abstract'); }
  print(indent = '') { throw new Error('Abstract'); }
}

// Hoja — objeto individual
class File extends FileSystemNode {
  constructor(name, size) { super(); this.name = name; this._size = size; }
  getSize() { return this._size; }
  print(indent = '') { return indent + '📄 ' + this.name + ' (' + this._size + ' KB)'; }
}

// Composite — contiene otros nodos
class Directory extends FileSystemNode {
  constructor(name) { super(); this.name = name; this.children = []; }
  add(node) { this.children.push(node); }
  getSize() {
    return this.children.reduce((sum, c) => sum + c.getSize(), 0);
  }
  print(indent = '') {
    let out = indent + '📁 ' + this.name + ' (' + this.getSize() + ' KB)';
    for (const c of this.children) out += '\\n' + c.print(indent + '  ');
    return out;
  }
}

const root = new Directory('root');
root.add(new File('index.html', 15));
const src = new Directory('src');
src.add(new File('app.js', 42));
root.add(src);
root.getSize(); // 57 — trata directorios y archivos uniformemente</code></pre>

<p>El poder del Composite: el cliente llama a <code>getSize()</code> sin saber si el nodo es un archivo o un directorio — la estructura recursiva se encarga de todo.</p>
`},

  { id:'decorator', title:'Decorator', content: `
<h2>Decorator</h2>
<div class="pattern-card">
  <h4>Decorator <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Añadir <strong>responsabilidades adicionales</strong> a un objeto dinámicamente, en tiempo de ejecución. El Decorator proporciona una alternativa flexible a la herencia para extender funcionalidad.</p>
</div>

<h3>El Problema</h3>
<p>Tienes una clase Notifier que envía notificaciones por email. Ahora quieres también SMS, Slack, y combinaciones como email+SMS. Con herencia creas EmailSMSNotifier, EmailSlackNotifier, SMSSlackNotifier, EmailSMSSlackNotifier — explosión combinatoria. Y no puedes cambiar el comportamiento en runtime.</p>

<pre><code>// Componente base
class Notifier {
  send(msg) { return 'Enviando: ' + msg; }
}

// Decorador base — envuelve a otro notifier
class NotifierDecorator {
  constructor(wrapped) { this.wrapped = wrapped; }
  send(msg) { return this.wrapped.send(msg); }
}

// Decoradores concretos
class SMSDecorator extends NotifierDecorator {
  send(msg) { return this.wrapped.send(msg) + ' [SMS: ' + msg + ']'; }
}
class SlackDecorator extends NotifierDecorator {
  send(msg) { return this.wrapped.send(msg) + ' [Slack: ' + msg + ']'; }
}

// Componer en runtime
let notifier = new Notifier();
notifier = new SMSDecorator(notifier);
notifier = new SlackDecorator(notifier);
notifier.send('Hola');
// "Enviando: Hola [SMS: Hola] [Slack: Hola]"</code></pre>

<h3>Decorator vs Herencia</h3>
<ul>
  <li>Herencia: comportamiento fijo en <strong>tiempo de compilación</strong>, afecta a toda la clase.</li>
  <li>Decorator: comportamiento añadido en <strong>tiempo de ejecución</strong>, por objeto individual.</li>
  <li>Los decoradores siguen el <strong>Principio Abierto/Cerrado</strong>: abierto a extensión, cerrado a modificación.</li>
</ul>

<h3>Decorator en JavaScript Nativo</h3>
<p>La propuesta de decoradores de ECMAScript (Stage 3) permite anotar clases, métodos y propiedades con <code>@decorator</code>. No confundir el patrón Decorator (wrapper de objetos) con los decoradores de sintaxis de JS (que son metacódigo que modifica la definición de clases).</p>
`},

  { id:'facade', title:'Facade', content: `
<h2>Facade</h2>
<div class="pattern-card">
  <h4>Facade (Fachada) <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Proporcionar una <strong>interfaz unificada y simplificada</strong> a un conjunto de interfaces en un subsistema. Define una capa de nivel superior que hace el subsistema más fácil de usar.</p>
</div>

<h3>Analogía</h3>
<p>El botón de «Pedir Ahora» en una app de comida. Detrás de ese botón hay: validar inventario, calcular impuestos, procesar pago, notificar al restaurante, asignar repartidor, enviar confirmación SMS y email. El cliente solo ve un botón.</p>

<pre><code>// Subsistema complejo — muchas clases
class Inventory  { check(item)  { /* ... */ } }
class Payment    { process(amt){ /* ... */ } }
class Shipping   { schedule()  { /* ... */ } }
class Notifier   { send(msg)   { /* ... */ } }

// Facade — simplifica todo
class OrderFacade {
  constructor() {
    this.inventory = new Inventory();
    this.payment   = new Payment();
    this.shipping  = new Shipping();
    this.notifier  = new Notifier();
  }

  placeOrder(item, amount, address) {
    if (!this.inventory.check(item)) return 'Sin stock';
    if (!this.payment.process(amount)) return 'Pago fallido';
    this.shipping.schedule();
    this.notifier.send('Confirmado');
    return '¡Orden completada!';
  }
}

// Cliente: una llamada
const facade = new OrderFacade();
facade.placeOrder('Pizza', 25.99, 'Calle 123');</code></pre>

<p>El Facade <strong>no encapsula</strong> el subsistema — si el cliente necesita acceso directo a las clases internas, puede hacerlo. El Facade es una capa de conveniencia, no una restricción de acceso.</p>
`},

  { id:'flyweight', title:'Flyweight', content: `
<h2>Flyweight</h2>
<div class="pattern-card">
  <h4>Flyweight <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Usar <strong>compartición</strong> para soportar eficientemente grandes cantidades de objetos de grano fino, separando el estado intrínseco (compartido) del extrínseco (contextual).</p>
</div>

<h3>El Problema</h3>
<p>Un editor de texto que crea un objeto por cada carácter del documento. Con millones de caracteres, la memoria explota. Pero la mayoría de los caracteres 'a' son idénticos en fuente, color, tamaño — solo cambia su posición.</p>

<pre><code>// Flyweight — estado intrínseco (compartido)
class CharacterStyle {
  constructor(font, size, color) {
    this.font = font; this.size = size; this.color = color;
  }
}

// Flyweight Factory — garantiza compartir estilos iguales
class StyleFactory {
  #styles = new Map();
  get(font, size, color) {
    const key = font + '|' + size + '|' + color;
    if (!this.#styles.has(key)) {
      this.#styles.set(key, new CharacterStyle(font, size, color));
    }
    return this.#styles.get(key);
  }
  get count() { return this.#styles.size; }
}

// Contexto — estado extrínseco (posición) + referencia al flyweight
class Character {
  constructor(char, style, x, y) {
    this.char = char; this.style = style; this.x = x; this.y = y;
  }
}

const factory = new StyleFactory();
const style = factory.get('Arial', 12, 'black');
const chars = [];
for (let i = 0; i < 10000; i++) {
  chars.push(new Character('a', style, i * 8, 0)); // 10,000 chars, 1 estilo compartido
}</code></pre>

<p>Sin Flyweight: 10,000 objetos CharacterStyle. Con Flyweight: 1 objeto CharacterStyle compartido por 10,000 Characters. La clave es separar lo que <strong>no cambia</strong> (intrínseco) de lo que <strong>sí cambia</strong> (extrínseco).</p>
`},

  { id:'proxy', title:'Proxy', content: `
<h2>Proxy</h2>
<div class="pattern-card">
  <h4>Proxy <span class="tag tag-structural">Estructural</span></h4>
  <p><strong>Propósito:</strong> Proporcionar un <strong>sustituto o placeholder</strong> de otro objeto para controlar el acceso a él.</p>
</div>

<h3>Tipos de Proxy</h3>
<ul>
  <li><strong>Virtual Proxy:</strong> Crea objetos costosos bajo demanda (lazy initialization).</li>
  <li><strong>Protection Proxy:</strong> Controla el acceso basado en permisos.</li>
  <li><strong>Remote Proxy:</strong> Representa un objeto en otro espacio de direcciones (otra máquina).</li>
  <li><strong>Logging/Caching Proxy:</strong> Añade comportamiento como logging o cacheo.</li>
</ul>

<pre><code>// Virtual Proxy — lazy loading de imágenes
class Image {
  constructor(filename) { this.filename = filename; this._loadFromDisk(); }
  _loadFromDisk() { /* operación costosa */ }
  display() { return 'Mostrando ' + this.filename; }
}

class ImageProxy {
  constructor(filename) {
    this.filename = filename;
    this.realImage = null; // no carga hasta que se necesita
  }
  display() {
    if (!this.realImage) {
      this.realImage = new Image(this.filename); // carga lazy
    }
    return this.realImage.display();
  }
}</code></pre>

<pre><code>// Protection Proxy con JS Proxy nativo
function createProtectedObject(obj, allowedRoles) {
  return new Proxy(obj, {
    get(target, prop) {
      if (prop === 'salary' && !allowedRoles.includes('HR')) {
        throw new Error('Acceso denegado a salario');
      }
      return target[prop];
    }
  });
}

const employee = createProtectedObject(
  { name: 'Ana', salary: 75000 },
  ['manager']
);
employee.name;   // 'Ana'
employee.salary; // Error: Acceso denegado a salario</code></pre>

<p>JavaScript tiene soporte nativo de Proxy con el objeto <code>Proxy</code> (ES6), que permite interceptar operaciones como get, set, apply, construct, etc. — perfecto para implementar todo tipo de proxies de forma declarativa.</p>
`},

  { id:'behavioral-overview', title:'Patrones de Comportamiento — Visión General', content: `
<h2>Patrones de Comportamiento</h2>
<p>Los patrones de comportamiento se ocupan de los <strong>algoritmos</strong> y la <strong>asignación de responsabilidades</strong> entre objetos. No solo describen patrones de objetos o clases, sino también los patrones de <strong>comunicación</strong> entre ellos.</p>

<h3>Los 11 Patrones de Comportamiento del GoF</h3>
<ol>
  <li><strong>Chain of Responsibility</strong> — Pasa una solicitud a lo largo de una cadena de manejadores.</li>
  <li><strong>Command</strong> — Encapsula una solicitud como un objeto, permitiendo parametrizar clientes con colas, solicitudes y operaciones.</li>
  <li><strong>Interpreter</strong> — Dado un lenguaje, define una representación para su gramática junto con un intérprete.</li>
  <li><strong>Iterator</strong> — Proporciona una forma de acceder secuencialmente a elementos de una colección sin exponer su representación interna.</li>
  <li><strong>Mediator</strong> — Define un objeto que encapsula cómo interactúa un conjunto de objetos.</li>
  <li><strong>Memento</strong> — Captura y externaliza el estado interno de un objeto sin violar el encapsulamiento.</li>
  <li><strong>Observer</strong> — Define una dependencia uno-a-muchos entre objetos para que cuando uno cambie, todos los dependientes sean notificados.</li>
  <li><strong>State</strong> — Permite que un objeto altere su comportamiento cuando su estado interno cambia.</li>
  <li><strong>Strategy</strong> — Define una familia de algoritmos, encapsula cada uno y los hace intercambiables.</li>
  <li><strong>Template Method</strong> — Define el esqueleto de un algoritmo, difiriendo algunos pasos a las subclases.</li>
  <li><strong>Visitor</strong> — Representa una operación a realizar sobre elementos de una estructura de objetos.</li>
</ol>
`},

  { id:'chain-of-responsibility', title:'Chain of Responsibility', content: `
<h2>Chain of Responsibility</h2>
<div class="pattern-card">
  <h4>Chain of Responsibility <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Evitar acoplar el emisor de una solicitud a su receptor, dando a <strong>más de un objeto</strong> la oportunidad de manejar la solicitud. Encadena los objetos receptores y pasa la solicitud a lo largo de la cadena hasta que alguien la maneje.</p>
</div>

<h3>Analogía</h3>
<p>Soporte técnico por niveles: Nivel 1 intenta resolver; si no puede, escala a Nivel 2; si no, a Nivel 3. El cliente solo contacta al Nivel 1 — no sabe cuántos niveles existen ni quién resolverá finalmente.</p>

<pre><code>// Manejador base
class Handler {
  setNext(h) { this.next = h; return h; } // fluent para encadenar
  handle(request) {
    if (this.next) return this.next.handle(request);
    return 'Sin manejar: ' + request;
  }
}

class AuthHandler extends Handler {
  handle(req) {
    if (!req.user) return 'Error: No autenticado';
    return super.handle(req); // pasa al siguiente
  }
}
class RoleHandler extends Handler {
  handle(req) {
    if (req.user.role !== 'admin') return 'Error: No autorizado';
    return super.handle(req);
  }
}
class BusinessHandler extends Handler {
  handle(req) {
    return 'Procesado: ' + req.action;
  }
}

// Construir cadena
const auth = new AuthHandler();
const role = new RoleHandler();
const biz  = new BusinessHandler();
auth.setNext(role).setNext(biz);

// El cliente solo habla con el primer eslabón
auth.handle({ user: { role: 'admin' }, action: 'delete' }); // "Procesado: delete"
auth.handle({ user: null, action: 'delete' });               // "Error: No autenticado"
auth.handle({ user: { role: 'guest' }, action: 'delete' });  // "Error: No autorizado"</code></pre>

<p>El patrón es ubicuo en middleware de servidores web: Express, Koa, Django — cada middleware es un eslabón que decide si maneja la solicitud o la pasa al siguiente.</p>
`},

  { id:'command', title:'Command', content: `
<h2>Command</h2>
<div class="pattern-card">
  <h4>Command <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Encapsular una <strong>solicitud como un objeto</strong>, permitiendo parametrizar clientes con diferentes solicitudes, encolar solicitudes, registrar solicitudes, y soportar operaciones reversibles (undo).</p>
</div>

<pre><code>// Receptor — el que sabe hacer el trabajo real
class Light {
  turnOn()  { return 'Luz encendida'; }
  turnOff() { return 'Luz apagada'; }
}

// Commands — encapsulan la acción y sus parámetros
class TurnOnCommand {
  constructor(light) { this.light = light; }
  execute() { return this.light.turnOn(); }
  undo()    { return this.light.turnOff(); }
}
class TurnOffCommand {
  constructor(light) { this.light = light; }
  execute() { return this.light.turnOff(); }
  undo()    { return this.light.turnOn(); }
}

// Invoker — dispara comandos, no sabe qué hacen
class RemoteControl {
  constructor() { this.history = []; }
  press(command) {
    const result = command.execute();
    this.history.push(command);
    return result;
  }
  undo() {
    const cmd = this.history.pop();
    return cmd ? cmd.undo() : 'Nada que deshacer';
  }
}

const light = new Light();
const remote = new RemoteControl();
remote.press(new TurnOnCommand(light));  // "Luz encendida"
remote.press(new TurnOffCommand(light)); // "Luz apagada"
remote.undo();                           // "Luz encendida"</code></pre>

<h3>Usos comunes</h3>
<ul>
  <li>Sistemas de undo/redo (cada acción es un comando con undo)</li>
  <li>Colas de trabajos / job queues</li>
  <li>Transacciones (cada operación es un comando que puede hacer rollback)</li>
  <li>Menús y botones de UI (cada ítem del menú es un comando)</li>
  <li>Macros (un comando compuesto que ejecuta múltiples comandos)</li>
</ul>
`},

  { id:'interpreter', title:'Interpreter', content: `
<h2>Interpreter</h2>
<div class="pattern-card">
  <h4>Interpreter <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Dado un lenguaje, definir una representación para su <strong>gramática</strong> junto con un intérprete que use dicha representación para interpretar sentencias del lenguaje.</p>
</div>

<p>Es uno de los patrones menos usados en aplicaciones típicas. Su dominio natural son compiladores, intérpretes de lenguajes, evaluadores de expresiones, y motores de reglas de negocio. Si necesitas evaluar expresiones como <code>age > 18 AND country == 'MX'</code>, Interpreter modela cada regla como un objeto.</p>

<pre><code>// Intérprete para expresiones lógicas simples
class Context {
  constructor(data) { this.data = data; }
}

// Expresiones terminales
class Variable {
  constructor(name) { this.name = name; }
  interpret(ctx) { return ctx.data[this.name]; }
}
class Constant {
  constructor(value) { this.value = value; }
  interpret() { return this.value; }
}

// Expresiones no terminales
class Equals {
  constructor(left, right) { this.left = left; this.right = right; }
  interpret(ctx) { return this.left.interpret(ctx) === this.right.interpret(ctx); }
}
class And {
  constructor(left, right) { this.left = left; this.right = right; }
  interpret(ctx) { return this.left.interpret(ctx) && this.right.interpret(ctx); }
}

// Uso
const expr = new And(
  new Equals(new Variable('role'), new Constant('admin')),
  new Equals(new Variable('active'), new Constant(true))
);
expr.interpret(new Context({ role: 'admin', active: true }));  // true
expr.interpret(new Context({ role: 'guest', active: true }));  // false</code></pre>
`},

  { id:'iterator', title:'Iterator', content: `
<h2>Iterator</h2>
<div class="pattern-card">
  <h4>Iterator <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Proporcionar una forma de acceder <strong>secuencialmente</strong> a los elementos de una colección sin exponer su representación interna (lista, árbol, hash table, etc.).</p>
</div>

<p>JavaScript tiene soporte nativo de iteradores con el <strong>protocolo de iteración</strong> (<code>Symbol.iterator</code>). Los generadores (<code>function*</code>) son la forma más idiomática de implementar iteradores en JS.</p>

<pre><code>// Colección personalizada con iterador
class TreeNode {
  constructor(value) {
    this.value = value;
    this.left = null;
    this.right = null;
  }
}

class BinaryTree {
  constructor() { this.root = null; }

  // Implementa el protocolo iterable — recorrido in-order
  [Symbol.iterator]() {
    const stack = [];
    let current = this.root;

    return {
      next() {
        while (current) { stack.push(current); current = current.left; }
        if (stack.length === 0) return { done: true };
        const node = stack.pop();
        current = node.right;
        return { value: node.value, done: false };
      }
    };
  }
}

// Uso — el cliente itera sin saber que es un árbol binario
for (const value of tree) {
  console.log(value); // valores en orden
}</code></pre>

<h3>Iterator vs forEach</h3>
<p><code>forEach</code> ejecuta un callback por cada elemento. Iterator es más flexible: puedes pausar, reanudar, obtener elementos uno por uno bajo demanda, y usar <code>for...of</code> que funciona con <code>break</code>, <code>continue</code> y <code>return</code>.</p>
`},

  { id:'mediator', title:'Mediator', content: `
<h2>Mediator</h2>
<div class="pattern-card">
  <h4>Mediator <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Definir un objeto que <strong>encapsula cómo interactúa un conjunto de objetos</strong>. Promueve el bajo acoplamiento al evitar que los objetos se refieran entre sí explícitamente.</p>
</div>

<h3>Analogía</h3>
<p>Una torre de control aéreo. Los aviones no se comunican entre sí para coordinar aterrizajes — eso sería un caos. Todos se comunican con la torre, que centraliza y coordina.</p>

<pre><code>// Mediator — la torre de control
class ChatRoom {
  constructor() { this.users = {}; }
  register(user) { this.users[user.name] = user; user.room = this; }
  send(senderName, receiverName, message) {
    if (receiverName) {
      this.users[receiverName].receive(senderName, message); // privado
    } else {
      for (const [name, user] of Object.entries(this.users)) {
        if (name !== senderName) user.receive(senderName, message); // broadcast
      }
    }
  }
}

// Colegas — solo conocen al mediator
class User {
  constructor(name) { this.name = name; this.room = null; }
  send(to, msg) { this.room.send(this.name, to, msg); }
  receive(from, msg) { return from + ' → ' + this.name + ': ' + msg; }
}

const room = new ChatRoom();
const alice = new User('Alice');
const bob = new User('Bob');
room.register(alice);
room.register(bob);
alice.send('Bob', '¡Hola!'); // Alice envía a Bob sin conocerlo directamente</code></pre>

<p>El Mediator es el opuesto al Observer: en Observer, los objetos se observan entre sí (comunicación descentralizada); en Mediator, toda la comunicación pasa por un punto central.</p>
`},

  { id:'memento', title:'Memento', content: `
<h2>Memento</h2>
<div class="pattern-card">
  <h4>Memento <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Capturar y <strong>externalizar el estado interno</strong> de un objeto sin violar el encapsulamiento, para que el objeto pueda ser restaurado a ese estado más tarde.</p>
</div>

<p>Es el patrón detrás de <strong>undo/redo</strong>, snapshots, y checkpoints. Tres actores: el <strong>Originator</strong> (el objeto cuyo estado queremos guardar), el <strong>Memento</strong> (la cápsula que almacena el estado), y el <strong>Caretaker</strong> (quien guarda y restaura los mementos).</p>

<pre><code>// Originator — el editor de texto
class Editor {
  constructor() { this.content = ''; this.cursor = 0; }
  type(text) { this.content += text; this.cursor += text.length; }
  // Crea un memento con el estado actual
  save() { return new Memento(this.content, this.cursor); }
  // Restaura desde un memento
  restore(memento) {
    this.content = memento.getContent();
    this.cursor = memento.getCursor();
  }
}

// Memento — inmutable, solo el Originator lo lee
class Memento {
  #content; #cursor;
  constructor(content, cursor) { this.#content = content; this.#cursor = cursor; }
  getContent() { return this.#content; }
  getCursor()  { return this.#cursor; }
}

// Caretaker — guarda el historial
class History {
  constructor() { this.states = []; }
  push(memento) { this.states.push(memento); }
  pop() { return this.states.pop(); }
}

const editor = new Editor();
const history = new History();

editor.type('Hola ');
history.push(editor.save());
editor.type('Mundo');
// undo
editor.restore(history.pop());
editor.content; // 'Hola '</code></pre>
`},

  { id:'observer', title:'Observer', content: `
<h2>Observer</h2>
<div class="pattern-card">
  <h4>Observer (Publisher-Subscriber) <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Definir una <strong>dependencia uno-a-muchos</strong> entre objetos, de manera que cuando un objeto (el sujeto) cambia de estado, todos sus dependientes (observadores) son <strong>notificados y actualizados automáticamente</strong>.</p>
</div>

<p>Es uno de los patrones más ubicuos. React, Vue, RxJS, Redux, EventEmitter de Node.js — todos implementan variantes del Observer. En el corazón de la <strong>programación reactiva</strong>.</p>

<pre><code>// Subject — el que emite cambios
class Subject {
  constructor() { this.observers = []; }
  subscribe(observer) { this.observers.push(observer); }
  unsubscribe(observer) {
    this.observers = this.observers.filter(o => o !== observer);
  }
  notify(data) {
    for (const observer of this.observers) observer.update(data);
  }
}

// Observers — reaccionan a cambios
class Logger {
  update(data) { return 'Log: ' + JSON.stringify(data); }
}
class UIRenderer {
  update(data) { return 'Renderizando: ' + data.title; }
}

const subject = new Subject();
subject.subscribe(new Logger());
subject.subscribe(new UIRenderer());
subject.notify({ title: 'Nuevo Artículo', id: 1 });
// Ambos observers reciben la notificación</code></pre>

<h3>Observer vs Pub-Sub</h3>
<ul>
  <li><strong>Observer:</strong> El Subject conoce a sus Observers. Comunicación directa, síncrona típicamente. Bajo acoplamiento pero hay una relación directa.</li>
  <li><strong>Pub-Sub (Publisher-Subscriber):</strong> Hay un <strong>canal o broker</strong> intermedio (event bus, message queue). El publisher no sabe quién recibe; el subscriber no sabe quién emite. Comunicación totalmente desacoplada, puede ser asíncrona.</li>
  <li>Pub-Sub es a Observer lo que Mediator es a comunicación directa entre colegas: añade un intermediario para mayor desacoplamiento.</li>
</ul>
`},

  { id:'state', title:'State', content: `
<h2>State</h2>
<div class="pattern-card">
  <h4>State <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Permitir que un objeto <strong>altere su comportamiento</strong> cuando su estado interno cambia. El objeto parecerá cambiar de clase.</p>
</div>

<h3>El Problema</h3>
<p>Un documento que puede estar en estados: Borrador, En Revisión, Publicado. El método <code>publish()</code> debería comportarse diferente según el estado. Con condicionales (<code>if (state === 'draft') ... else if ...</code>), el código se vuelve un desastre de switches anidados imposible de extender.</p>

<pre><code>// Estados como clases separadas
class DraftState {
  publish(doc) {
    doc.setState(new ReviewState());
    return 'Documento enviado a revisión';
  }
  edit(doc) { return 'Editando borrador'; }
}
class ReviewState {
  publish(doc) {
    doc.setState(new PublishedState());
    return 'Documento publicado';
  }
  edit(doc) { return 'No se puede editar en revisión'; }
}
class PublishedState {
  publish(doc) { return 'Ya está publicado'; }
  edit(doc) { return 'No se puede editar después de publicado'; }
}

// Contexto — delega al estado actual
class Document {
  constructor() { this.state = new DraftState(); }
  setState(s) { this.state = s; }
  publish() { return this.state.publish(this); }
  edit()    { return this.state.edit(this); }
}

const doc = new Document();
doc.edit();    // "Editando borrador"
doc.publish(); // "Documento enviado a revisión"
doc.publish(); // "Documento publicado"
doc.edit();    // "No se puede editar después de publicado"</code></pre>

<h3>State vs Strategy</h3>
<p>Estructuralmente idénticos — composición con una interfaz intercambiable. La diferencia es la <strong>intención</strong>:</p>
<ul>
  <li><strong>State:</strong> El objeto cambia de estado <strong>internamente</strong>. Las transiciones son conocidas por los estados. El contexto puede no saber qué estado está activo.</li>
  <li><strong>Strategy:</strong> El cliente <strong>inyecta</strong> la estrategia desde fuera. Normalmente no hay transiciones entre estrategias — el cliente elige una y la mantiene.</li>
</ul>
`},

  { id:'strategy', title:'Strategy', content: `
<h2>Strategy</h2>
<div class="pattern-card">
  <h4>Strategy <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Definir una <strong>familia de algoritmos</strong>, encapsular cada uno, y hacerlos <strong>intercambiables</strong>. La estrategia permite que el algoritmo varíe independientemente de los clientes que lo usan.</p>
</div>

<pre><code>// Estrategias — diferentes algoritmos para calcular tarifas
class PricingStrategy {
  calculate(price) { throw new Error('Abstract'); }
}
class RegularPricing extends PricingStrategy {
  calculate(price) { return price; }
}
class PremiumPricing extends PricingStrategy {
  calculate(price) { return price * 0.9; } // 10% descuento
}
class HolidayPricing extends PricingStrategy {
  calculate(price) { return price * 0.75; } // 25% descuento
}

// Contexto — usa la estrategia, no sabe cuál
class ShoppingCart {
  constructor(pricingStrategy) {
    this.items = [];
    this.pricingStrategy = pricingStrategy;
  }
  setPricingStrategy(s) { this.pricingStrategy = s; }
  addItem(item) { this.items.push(item); }
  getTotal() {
    const sum = this.items.reduce((s, i) => s + i.price, 0);
    return this.pricingStrategy.calculate(sum);
  }
}

const cart = new ShoppingCart(new RegularPricing());
cart.addItem({ price: 100 });
cart.getTotal(); // 100
cart.setPricingStrategy(new HolidayPricing());
cart.getTotal(); // 75 — mismo carrito, diferente algoritmo</code></pre>

<h3>Estrategia con Funciones en JS</h3>
<p>En JavaScript, como las funciones son ciudadanos de primera clase, Strategy a menudo se reduce a pasar un callback:</p>
<pre><code>function sortByStrategy(arr, comparator) {
  return [...arr].sort(comparator);
}

const data = [5, 2, 9, 1];
sortByStrategy(data, (a, b) => a - b);     // ascendente
sortByStrategy(data, (a, b) => b - a);     // descendente
// comparator es la estrategia — no necesitas jerarquía de clases</code></pre>
`},

  { id:'template-method', title:'Template Method', content: `
<h2>Template Method</h2>
<div class="pattern-card">
  <h4>Template Method <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Definir el <strong>esqueleto de un algoritmo</strong> en una operación, difiriendo algunos pasos a las subclases. Permite que las subclases redefinan ciertos pasos de un algoritmo sin cambiar su estructura.</p>
</div>

<pre><code>// Clase base — define el esqueleto del algoritmo
class DataProcessor {
  // Template method — el esqueleto
  process() {
    const data = this.readData();   // paso 1
    const parsed = this.parse(data); // paso 2
    const result = this.analyze(parsed); // paso 3
    this.save(result);              // paso 4
    return result;
  }
  // Pasos que las subclases DEBEN implementar
  readData() { throw new Error('Abstract: readData'); }
  parse(data) { throw new Error('Abstract: parse'); }
  // Paso con implementación por defecto (hook)
  analyze(data) { return data; } // hook: las subclases PUEDEN sobrescribir
  save(result) { /* guardar en DB por defecto */ }
}

class CSVProcessor extends DataProcessor {
  readData() { return 'nombre,edad\\nAna,30'; }
  parse(data) {
    return data.split('\\n').slice(1).map(row => {
      const [name, age] = row.split(',');
      return { name, age: parseInt(age) };
    });
  }
  analyze(data) { return data.filter(p => p.age > 18); } // hook sobrescrito
}

const csv = new CSVProcessor();
csv.process(); // Ejecuta el esqueleto con pasos específicos de CSV</code></pre>

<h3>Template Method vs Strategy</h3>
<ul>
  <li><strong>Template Method:</strong> Usa <strong>herencia</strong>. El esqueleto está en la clase base; las subclases redefinen partes. Se resuelve en tiempo de compilación.</li>
  <li><strong>Strategy:</strong> Usa <strong>composición</strong>. El algoritmo completo se inyecta como objeto. Se puede cambiar en tiempo de ejecución.</li>
  <li>Regla práctica: «Prefiere composición sobre herencia» — Strategy suele ser más flexible. Pero Template Method es más simple cuando la estructura del algoritmo es fija y solo algunos pasos varían.</li>
</ul>
`},

  { id:'visitor', title:'Visitor', content: `
<h2>Visitor</h2>
<div class="pattern-card">
  <h4>Visitor <span class="tag tag-behavioral">Comportamiento</span></h4>
  <p><strong>Propósito:</strong> Representar una <strong>operación</strong> a realizar sobre los elementos de una estructura de objetos. Permite definir una nueva operación <strong>sin cambiar las clases</strong> de los elementos sobre los que opera.</p>
</div>

<p>Visitor resuelve el problema de añadir operaciones a una jerarquía de clases estable sin modificarlas (Principio Abierto/Cerrado). Si tienes una jerarquía de nodos (AST de un compilador, formas geométricas, elementos de UI) y necesitas añadir nuevas operaciones frecuentemente, Visitor es tu patrón.</p>

<pre><code>// Elementos — aceptan un visitor
class Circle {
  constructor(r) { this.radius = r; }
  accept(visitor) { return visitor.visitCircle(this); }
}
class Square {
  constructor(s) { this.side = s; }
  accept(visitor) { return visitor.visitSquare(this); }
}

// Visitors — cada uno es una operación diferente
class AreaCalculator {
  visitCircle(circle) { return Math.PI * circle.radius ** 2; }
  visitSquare(square) { return square.side ** 2; }
}
class JSONExporter {
  visitCircle(circle) { return JSON.stringify({ type:'circle', radius:circle.radius }); }
  visitSquare(square) { return JSON.stringify({ type:'square', side:square.side }); }
}

// Añadir nueva operación sin tocar Circle ni Square:
class XMLExporter {
  visitCircle(c) { return \`&lt;circle r="\${c.radius}"/&gt;\`; }
  visitSquare(s) { return \`&lt;square side="\${s.side}"/&gt;\`; }
}

const shapes = [new Circle(5), new Square(3)];
const areaCalc = new AreaCalculator();
shapes.map(s => s.accept(areaCalc)); // [78.54, 9]</code></pre>

<h3>Double Dispatch</h3>
<p>Visitor se basa en <strong>double dispatch</strong>: el cliente llama a <code>element.accept(visitor)</code> (primer dispatch), y dentro de <code>accept</code>, el elemento llama a <code>visitor.visitCircle(this)</code> (segundo dispatch). Esto permite que el método correcto del visitor sea seleccionado basado en <strong>dos tipos</strong>: el tipo del elemento y el tipo del visitor.</p>
`},

  { id:'js-patterns', title:'Patrones Específicos de JavaScript', content: `
<h2>Patrones Propios de JavaScript</h2>

<h3>Module Pattern (IIFE)</h3>
<p>Antes de los módulos ES, se usaban IIFEs (Immediately Invoked Function Expressions) para crear ámbitos privados y evitar contaminar el scope global:</p>
<pre><code>const Counter = (function() {
  let count = 0; // privado
  return {
    increment() { return ++count; },
    decrement() { return --count; },
    get value() { return count; }
  };
})();
Counter.increment(); // 1
Counter.count;       // undefined — privado</code></pre>

<h3>Revealing Module Pattern</h3>
<p>Variante del Module Pattern que define todo en privado y solo «revela» un subconjunto. Más legible porque todas las definiciones están en el mismo lugar:</p>
<pre><code>const UserService = (function() {
  const API_URL = '/api/users';
  function _fetchJSON(url) { /* helper privado */ }
  function getAll() { return _fetchJSON(API_URL); }
  function getById(id) { return _fetchJSON(API_URL + '/' + id); }
  // Revelar solo lo público
  return { getAll, getById };
})();</code></pre>

<h3>ES Modules como Singleton Nativo</h3>
<p>Los módulos ES se evalúan una sola vez y se cachean. Cada importador recibe la misma referencia — comportamiento Singleton sin código extra:</p>
<pre><code>// config.js
export default { theme: 'dark', lang: 'es' };
// Todos los imports reciben el mismo objeto</code></pre>

<h3>Observable / Reactive Pattern</h3>
<p>RxJS, el patrón Observer llevado a operadores funcionales sobre streams de eventos:</p>
<pre><code>import { fromEvent } from 'rxjs';
import { debounceTime, map } from 'rxjs/operators';

fromEvent(input, 'input')
  .pipe(
    debounceTime(300),
    map(e => e.target.value)
  )
  .subscribe(value => console.log(value));</code></pre>

<h3>Higher-Order Components (React)</h3>
<p>Esencialmente el patrón Decorator aplicado a componentes de React:</p>
<pre><code>function withAuth(Component) {
  return function AuthenticatedComponent(props) {
    if (!currentUser) return &lt;Login /&gt;;
    return &lt;Component {...props} user={currentUser} /&gt;;
  };
}</code></pre>
`},

  { id:'architectural', title:'Patrones Arquitectónicos', content: `
<h2>Patrones Arquitectónicos</h2>
<p>A diferencia de los patrones de diseño (que operan a nivel de clases y objetos), los patrones arquitectónicos operan a nivel de <strong>módulos, subsistemas y sistemas completos</strong>.</p>

<h3>MVC (Model-View-Controller)</h3>
<ul>
  <li><strong>Model:</strong> Datos y lógica de negocio. No sabe nada de la UI.</li>
  <li><strong>View:</strong> Presentación. Observa al Model y se actualiza cuando cambia (Observer).</li>
  <li><strong>Controller:</strong> Recibe input del usuario, actualiza el Model. Hace de intermediario.</li>
</ul>

<h3>MVVM (Model-View-ViewModel)</h3>
<p>Evolución de MVC popularizada por frameworks como Knockout, Angular, Vue:</p>
<ul>
  <li><strong>Model:</strong> Igual que en MVC.</li>
  <li><strong>View:</strong> UI declarativa con data binding.</li>
  <li><strong>ViewModel:</strong> Expone el Model en forma adaptada a la View. Implementa el binding: cambios en View → ViewModel → Model, y viceversa.</li>
</ul>

<h3>Flux / Redux</h3>
<p>Arquitectura de flujo unidireccional creada por Facebook para manejar estado en aplicaciones complejas:</p>
<ul>
  <li><strong>Store:</strong> Única fuente de verdad. Estado inmutable.</li>
  <li><strong>Actions:</strong> Objetos planos que describen qué pasó (patrón Command).</li>
  <li><strong>Reducer (o Dispatcher):</strong> Función pura que recibe el estado anterior y una acción, devuelve el nuevo estado.</li>
  <li>Flujo unidireccional: View → Action → Reducer → Store → View. Sin flujos bidireccionales que causen ciclos infinitos.</li>
</ul>

<h3>Microservicios vs Monolito</h3>
<ul>
  <li><strong>Monolito:</strong> Toda la aplicación en un solo deployable. Simple al inicio, complejo al escalar.</li>
  <li><strong>Microservicios:</strong> Servicios pequeños, independientes, deployables por separado. Cada uno con su propia base de datos. Complejidad operativa alta pero escalabilidad independiente.</li>
  <li><strong>Modular Monolith:</strong> Término medio: un solo deployable pero con módulos bien definidos y baja dependencia interna. Buen punto de partida para la mayoría de los proyectos.</li>
</ul>
`},

  { id:'solid', title:'Principios SOLID y Patrones', content: `
<h2>Principios SOLID y su Relación con Patrones</h2>

<p>Los patrones de diseño del GoF son implementaciones concretas de los principios SOLID. Entender esta conexión te ayuda a saber <strong>cuándo</strong> usar cada patrón.</p>

<h3>S — Single Responsibility Principle</h3>
<p>Una clase debe tener una única razón para cambiar.</p>
<ul>
  <li><strong>Facade:</strong> Agrupa un subsistema complejo, pero delega cada responsabilidad a su clase correspondiente.</li>
  <li><strong>Decorator:</strong> Cada decorador añade una responsabilidad concreta sin mezclarlas.</li>
</ul>

<h3>O — Open/Closed Principle</h3>
<p>Abierto a extensión, cerrado a modificación.</p>
<ul>
  <li><strong>Strategy:</strong> Nuevas estrategias sin modificar el contexto.</li>
  <li><strong>Decorator:</strong> Nuevos decoradores sin modificar los existentes.</li>
  <li><strong>Observer:</strong> Nuevos observers sin modificar el subject.</li>
  <li><strong>Visitor:</strong> Nuevas operaciones sin modificar los elementos.</li>
</ul>

<h3>L — Liskov Substitution Principle</h3>
<p>Las subclases deben ser sustituibles por sus clases base sin alterar el comportamiento.</p>
<ul>
  <li><strong>Template Method:</strong> Las subclases implementan pasos específicos pero respetan el contrato del esqueleto.</li>
  <li><strong>Factory Method:</strong> Las subclases devuelven subtipos compatibles con la interfaz esperada.</li>
</ul>

<h3>I — Interface Segregation Principle</h3>
<p>No fuerces a un cliente a depender de interfaces que no usa.</p>
<ul>
  <li><strong>Adapter:</strong> Adapta una interfaz ancha a la interfaz delgada que el cliente realmente necesita.</li>
  <li><strong>Proxy:</strong> Expone una interfaz controlada en lugar de la interfaz completa del sujeto real.</li>
</ul>

<h3>D — Dependency Inversion Principle</h3>
<p>Depende de abstracciones, no de concreciones.</p>
<ul>
  <li><strong>Abstract Factory:</strong> El cliente depende de la interfaz de la factory, no de la implementación concreta.</li>
  <li><strong>Bridge:</strong> Tanto la abstracción como la implementación dependen de la interfaz compartida.</li>
  <li><strong>Strategy:</strong> El contexto depende de la interfaz Strategy, no de estrategias concretas.</li>
</ul>

<h3>Regla de Oro</h3>
<p>«Programa a una interfaz, no a una implementación» — este principio subyace a la mayoría de los patrones GoF. Al depender de interfaces (o clases abstractas), el código se vuelve componible, testeable y extensible.</p>
`},
];

// ─── QUESTION BANK ─────────────────────────────────────────
const QUESTIONS = [
  // === CREATIONAL ===
  { id:1, category:'creational', question:'¿Cuál es el propósito principal del patrón Singleton?', options:['Garantizar una única instancia de una clase y proveer acceso global a ella','Crear familias de objetos relacionados','Separar construcción de representación','Clonar objetos existentes'], correct:0, explanation:'Singleton garantiza que una clase tenga exactamente una instancia y proporciona un punto de acceso global.' },
  { id:2, category:'creational', question:'¿Qué método caracteriza al patrón Singleton?', options:['getInstance()','build()','clone()','create()'], correct:0, explanation:'El método estático getInstance() devuelve la única instancia, creándola si no existe (lazy initialization).' },
  { id:3, category:'creational', question:'¿Cuál es la diferencia clave entre Factory Method y Abstract Factory?', options:['Factory Method usa herencia; Abstract Factory usa composición','Factory Method crea familias; Abstract Factory crea un producto','Son el mismo patrón con nombres diferentes','Factory Method es estático; Abstract Factory es dinámico'], correct:0, explanation:'Factory Method difiere la creación a subclases (herencia). Abstract Factory se pasa como objeto (composición) y crea familias de productos relacionados.' },
  { id:4, category:'creational', question:'¿Qué método finaliza la construcción en el patrón Builder?', options:['build()','execute()','getInstance()','create()'], correct:0, explanation:'El método build() construye y devuelve el objeto final después de configurar todos los parámetros paso a paso.' },
  { id:5, category:'creational', question:'¿Cuál es una crítica principal al patrón Singleton?', options:['Es estado global mutable que dificulta el testing unitario','No permite herencia','Es demasiado complejo de implementar','No funciona en JavaScript'], correct:0, explanation:'Singleton es esencialmente estado global mutable. Dificulta el testing porque los tests comparten estado y no pueden aislarse.' },
  { id:6, category:'creational', question:'¿Cuál es la principal desventaja del patrón Builder?', options:['Requiere crear una clase Builder adicional, aumentando la complejidad del código','No permite encadenar métodos','Solo funciona con clases abstractas','No valida los parámetros antes de construir'], correct:0, explanation:'El Builder añade una clase extra (el builder mismo). Solo se justifica cuando el objeto tiene muchos parámetros opcionales o requiere validación paso a paso.' },
  { id:7, category:'creational', question:'¿Qué método de JavaScript implementa el patrón Prototype de forma nativa?', options:['Object.create()','Object.assign()','JSON.parse()','Object.freeze()'], correct:0, explanation:'Object.create(proto) crea un nuevo objeto con el prototipo especificado, implementando el patrón Prototype de forma nativa.' },
  { id:8, category:'creational', question:'¿En qué se diferencia Prototype de los otros patrones creacionales?', options:['Crea objetos clonando una instancia existente en lugar de instanciar desde cero','Es el único patrón creacional que usa herencia','No requiere de una clase base abstracta','Solo funciona con objetos inmutables'], correct:0, explanation:'Prototype crea nuevos objetos copiando (clonando) un objeto prototípico existente. Los demás construyen desde cero mediante constructores, fábricas o builders.' },

  // === STRUCTURAL ===
  { id:9, category:'structural', question:'¿Qué problema resuelve el patrón Adapter?', options:['Incompatibilidad de interfaces entre clases que necesitan colaborar','Creación de objetos complejos','Comunicación entre muchos objetos','Optimización de memoria'], correct:0, explanation:'Adapter convierte la interfaz de una clase en otra que el cliente espera, permitiendo que clases con interfaces incompatibles trabajen juntas.' },
  { id:10, category:'structural', question:'¿Cuál es la diferencia clave entre Bridge y Strategy?', options:['Bridge es estructural (separa abstracción de implementación en el diseño); Strategy es de comportamiento (cambia algoritmo en runtime)','Son exactamente iguales en implementación','Bridge usa herencia; Strategy usa composición','Bridge es para UI; Strategy es para backend'], correct:0, explanation:'Aunque la estructura es similar (composición + interfaz), Bridge separa abstracción de implementación desde el diseño, mientras Strategy permite cambiar algoritmos en runtime.' },
  { id:11, category:'structural', question:'¿Qué estructura de datos representa naturalmente el patrón Composite?', options:['Árbol (jerarquía parte-todo)','Cola FIFO','Tabla hash','Grafo dirigido acíclico'], correct:0, explanation:'Composite organiza objetos en estructuras de árbol representando jerarquías parte-todo, donde hojas y compuestos comparten la misma interfaz.' },
  { id:12, category:'structural', question:'¿Qué principio SOLID implementa especialmente bien el patrón Decorator?', options:['Open/Closed — abierto a extensión, cerrado a modificación','Single Responsibility','Liskov Substitution','Interface Segregation'], correct:0, explanation:'Decorator permite añadir comportamiento sin modificar el código existente — extiende funcionalidad envolviendo objetos, no alterándolos.' },
  { id:13, category:'structural', question:'¿Cuál es la diferencia entre Facade y Adapter?', options:['Facade simplifica un subsistema complejo; Adapter cambia la interfaz de una clase existente','Facade cambia interfaces; Adapter simplifica subsistemas','Son el mismo patrón con nombres diferentes','Facade usa herencia; Adapter usa composición'], correct:0, explanation:'Facade proporciona una interfaz simplificada a un subsistema complejo. Adapter hace que una interfaz existente encaje con lo que el cliente espera.' },
  { id:14, category:'structural', question:'En Flyweight, ¿cómo se divide el estado del objeto?', options:['Intrínseco (compartido) y Extrínseco (contextual)','Público y Privado','Estático y Dinámico','Abstracto y Concreto'], correct:0, explanation:'Flyweight separa el estado intrínseco (compartido entre todas las instancias, ej: estilo de fuente) del extrínseco (específico de cada contexto, ej: posición en pantalla).' },
  { id:15, category:'structural', question:'¿Qué tipo de Proxy crea el objeto real solo cuando es necesario?', options:['Virtual Proxy','Protection Proxy','Remote Proxy','Smart Proxy'], correct:0, explanation:'Virtual Proxy implementa lazy initialization: el objeto real solo se crea cuando se necesita por primera vez.' },
  { id:16, category:'structural', question:'¿Qué objeto nativo de JavaScript (ES6) facilita implementar el patrón Proxy?', options:['Proxy','Reflect','Object.defineProperty','Symbol'], correct:0, explanation:'El objeto Proxy de ES6 permite interceptar operaciones fundamentales (get, set, apply, construct) sobre otro objeto, perfecto para implementar proxies.' },

  // === BEHAVIORAL ===
  { id:17, category:'behavioral', question:'¿Cuál es el propósito del patrón Chain of Responsibility?', options:['Pasar una solicitud a lo largo de una cadena de manejadores hasta que uno la procese','Ejecutar comandos en secuencia','Sincronizar el estado entre objetos','Crear una jerarquía de objetos'], correct:0, explanation:'Chain of Responsibility permite que múltiples objetos tengan la oportunidad de manejar una solicitud, pasándola por una cadena hasta que alguien la procese o se agote la cadena.' },
  { id:18, category:'behavioral', question:'¿Qué framework web es un ejemplo clásico del patrón Chain of Responsibility?', options:['Express.js (middleware)','React (componentes)','Vue.js (directivas)','Angular (servicios)'], correct:0, explanation:'El middleware de Express (y Koa, Django, etc.) es Chain of Responsibility: cada middleware decide si maneja la request o la pasa al siguiente con next().' },
  { id:19, category:'behavioral', question:'¿Qué permite hacer el patrón Command que sería difícil sin él?', options:['Undo/Redo de operaciones','Herencia múltiple','Serialización automática','Compilación JIT'], correct:0, explanation:'Al encapsular cada acción como un objeto con execute() y undo(), Command habilita undo/redo, colas de comandos, transacciones y macros de forma natural.' },
  { id:20, category:'behavioral', question:'¿Qué protocolo de JavaScript implementa el patrón Iterator de forma nativa?', options:['Symbol.iterator','Symbol.toPrimitive','Symbol.asyncIterator','Object.entries()'], correct:0, explanation:'Symbol.iterator es el well-known symbol que define el protocolo iterable. Los objetos que lo implementan pueden usarse con for...of.' },
  { id:21, category:'behavioral', question:'¿Cuál es la diferencia fundamental entre Observer y Mediator?', options:['Observer es descentralizado (objetos se notifican directamente); Mediator centraliza la comunicación','Observer es más moderno; Mediator está obsoleto','Observer usa herencia; Mediator usa composición','Observer solo funciona con eventos del DOM'], correct:0, explanation:'En Observer, los objetos se conocen y notifican directamente (aunque con bajo acoplamiento). En Mediator, toda comunicación pasa por un punto central que encapsula las interacciones.' },
  { id:22, category:'behavioral', question:'¿Cuál es la diferencia entre Observer y Pub-Sub?', options:['Observer tiene relación directa Subject-Observer; Pub-Sub usa un canal/broker intermediario','Son exactamente lo mismo','Observer es asíncrono; Pub-Sub es síncrono','Pub-Sub solo funciona con Redis'], correct:0, explanation:'En Pub-Sub hay un broker/canal que desacopla totalmente al publisher del subscriber. En Observer, el Subject mantiene y notifica directamente a sus Observers.' },
  { id:23, category:'behavioral', question:'¿Qué diferencia State de Strategy?', options:['En State, el objeto cambia de estado internamente; en Strategy, el cliente inyecta la estrategia desde fuera','State es creacional; Strategy es estructural','State usa herencia; Strategy usa composición','State es para frontend; Strategy es para backend'], correct:0, explanation:'La estructura es similar, pero en State las transiciones son manejadas internamente por los estados; en Strategy el cliente elige y mantiene la estrategia.' },
  { id:24, category:'behavioral', question:'¿En qué se diferencia Template Method de Strategy?', options:['Template Method usa herencia (esqueleto en clase base); Strategy usa composición (estrategia inyectada)','Template Method es creacional; Strategy es estructural','Template Method solo funciona en Java','Strategy es más simple que Template Method en todos los casos'], correct:0, explanation:'Template Method define el esqueleto en la clase base y las subclases redefinen pasos (herencia). Strategy inyecta el algoritmo completo como objeto (composición). "Prefiere composición sobre herencia".' },
  { id:25, category:'behavioral', question:'¿Qué técnica de despacho utiliza el patrón Visitor?', options:['Double Dispatch','Single Dispatch','Triple Dispatch','Multiple Inheritance'], correct:0, explanation:'Visitor usa double dispatch: el primer dispatch (element.accept) determina el tipo del elemento; el segundo (visitor.visitX) determina la operación correcta basada en ambos tipos.' },
  { id:26, category:'behavioral', question:'¿Cuál es el principal inconveniente del patrón Visitor?', options:['Añadir un nuevo Elemento requiere modificar todos los Visitors existentes','No permite añadir nuevas operaciones','Rompe el encapsulamiento de los elementos','Requiere herencia múltiple'], correct:0, explanation:'Visitor facilita añadir operaciones (Visitors) sin tocar los Elementos. Pero añadir un nuevo tipo de Elemento obliga a actualizar toda la jerarquía de Visitors.' },
  { id:27, category:'behavioral', question:'¿Qué patrón usa el historial de navegación de un editor de texto?', options:['Memento (para undo/redo)','Observer (para notificar cambios)','Strategy (para diferentes formatos)','State (para modos de edición)'], correct:0, explanation:'Memento captura y restaura el estado del editor. El Caretaker (historial) guarda una pila de Mementos para implementar undo/redo.' },
  { id:28, category:'behavioral', question:'¿Cuál es la diferencia entre Command y Memento?', options:['Command encapsula una acción para ejecutar/deshacer; Memento encapsula un estado para restaurar','Command es estructural; Memento es creacional','Command solo funciona con UI; Memento solo con archivos','Son exactamente lo mismo'], correct:0, explanation:'Command encapsula una operación (execute/undo); Memento encapsula un snapshot del estado. A menudo se usan juntos: Command guarda un Memento antes de ejecutar para poder hacer undo.' },

  // === MIXED / COMPARATIVE ===
  { id:29, category:'mixed', question:'¿Qué tres categorías de patrones definió el Gang of Four?', options:['Creacionales, Estructurales, de Comportamiento','De Objeto, de Clase, de Interfaz','Abstractos, Concretos, Mixtos','Síncronos, Asíncronos, Reactivos'], correct:0, explanation:'GoF organizó 23 patrones en: Creacionales (5), Estructurales (7) y de Comportamiento (11).' },
  { id:30, category:'mixed', question:'¿Cuántos patrones catalogó el Gang of Four en su libro original (1994)?', options:['23','15','31','42'], correct:0, explanation:'Design Patterns: Elements of Reusable Object-Oriented Software (1994) catalogó 23 patrones: 5 creacionales, 7 estructurales, 11 de comportamiento.' },
  { id:31, category:'mixed', question:'¿De qué campo tomó prestado el concepto de patrones el Gang of Four?', options:['Arquitectura (Christopher Alexander)','Biología (sistemas evolutivos)','Matemáticas (teoría de grafos)','Física (mecánica cuántica)'], correct:0, explanation:'El arquitecto Christopher Alexander introdujo patrones en "A Pattern Language" (1977). GoF adaptó el concepto al diseño de software.' },
  { id:32, category:'mixed', question:'¿Qué principio SOLID subyace a la mayoría de patrones GoF?', options:['Programa a una interfaz, no a una implementación (DIP)','Una clase, una responsabilidad (SRP)','Abierto a extensión, cerrado a modificación (OCP)','Sustituibilidad de subtipos (LSP)'], correct:0, explanation:'"Programa a una interfaz, no a una implementación" (Dependency Inversion) es el principio más transversal: la mayoría de los patrones introducen interfaces/abstracciones para desacoplar cliente de implementación.' },
  { id:33, category:'mixed', question:'¿Qué es un anti-patrón?', options:['Una solución que parece buena pero produce consecuencias negativas','Un patrón de diseño obsoleto','Un patrón que solo funciona en un lenguaje','Una alternativa más simple a un patrón GoF'], correct:0, explanation:'Un anti-patrón es una práctica común que parece resolver un problema pero termina causando más daño que beneficio (God Object, Spaghetti Code, Golden Hammer).' },
  { id:34, category:'creational', question:'En Abstract Factory, ¿qué garantiza la fábrica sobre los productos creados?', options:['Que los productos pertenecen a la misma familia y son compatibles entre sí','Que los productos son más rápidos de crear','Que los productos son inmutables','Que los productos no necesitan interfaz común'], correct:0, explanation:'Abstract Factory garantiza que todos los objetos creados pertenecen a la misma familia (ej: todos son estilo Windows o todos estilo Mac), asegurando compatibilidad.' },
  { id:35, category:'structural', question:'¿Qué sucede si no usas el patrón Flyweight para un editor de texto con millones de caracteres?', options:['La aplicación consume memoria excesiva al crear objetos duplicados para cada carácter','El editor no puede mostrar texto','Los caracteres aparecen desordenados','No se pueden usar diferentes fuentes'], correct:0, explanation:'Sin Flyweight, cada carácter sería un objeto independiente con sus propios datos de estilo (fuente, color, tamaño), consumiendo memoria masiva para información redundante.' },

  // === MORE QUESTIONS ===
  { id:36, category:'behavioral', question:'¿En qué patrón se basa RxJS (Reactive Extensions for JavaScript)?', options:['Observer','Strategy','Command','Memento'], correct:0, explanation:'RxJS es una implementación del patrón Observer con operadores funcionales sobre streams de eventos asíncronos (Observables).' },
  { id:37, category:'mixed', question:'¿Qué patrón usa Redux para representar los cambios de estado?', options:['Command (las acciones son comandos)','Observer (los componentes observan el store)','Singleton (el store es único)','Todas las anteriores'], correct:3, explanation:'Redux usa Command (acciones), Observer (componentes suscritos al store), y Singleton (un único store). Es un ejemplo de cómo los patrones se componen en sistemas reales.' },
  { id:38, category:'creational', question:'¿Cuándo es preferible una Simple Factory a un Factory Method completo?', options:['Cuando la lógica de creación es simple y no necesitas extensibilidad por herencia','Siempre, en todos los casos','Nunca — Simple Factory no es un patrón GoF válido','Cuando trabajas con clases abstractas'], correct:0, explanation:'Una simple función con un switch/if es suficiente cuando no necesitas que las subclases extiendan la creación. No toda creación de objetos necesita el patrón completo.' },
  { id:39, category:'structural', question:'¿Qué patrón describe mejor la relación entre el sistema de archivos y el comando ls/du en Linux?', options:['Composite — archivos y directorios comparten interfaz (getSize)','Adapter — convierte entre formatos','Facade — simplifica acceso al disco','Proxy — controla permisos de archivo'], correct:0, explanation:'El sistema de archivos es el ejemplo canónico de Composite: los directorios contienen archivos y otros directorios, y operaciones como getSize funcionan uniformemente en ambos.' },
  { id:40, category:'creational', question:'¿Qué patrón creacional usarías para construir un objeto con 20 parámetros opcionales?', options:['Builder','Singleton','Factory Method','Prototype'], correct:0, explanation:'Builder es ideal para objetos con muchos parámetros opcionales. Evita constructores telescópicos y permite una interfaz fluida y validación paso a paso.' },
  { id:41, category:'behavioral', question:'¿Cuál de estos NO es un actor en el patrón Memento?', options:['Command — ejecuta la operación sobre el memento','Originator — crea y restaura mementos','Memento — almacena el estado','Caretaker — guarda y recupera mementos'], correct:0, explanation:'Memento tiene tres actores: Originator (crea/restaura), Memento (cápsula de estado), y Caretaker (guarda historial). Command no es parte de Memento, aunque pueden usarse juntos.' },
  { id:42, category:'mixed', question:'¿Cuál de estos NO es un patrón de diseño GoF?', options:['MVC (Model-View-Controller)','Factory Method','Decorator','Observer'], correct:0, explanation:'MVC es un patrón arquitectónico, no un patrón GoF. Los 23 GoF operan a nivel de clases/objetos; MVC opera a nivel de módulos del sistema.' },
  { id:43, category:'mixed', question:'¿Qué técnica de JavaScript anterior a ES6 implementaba el Module Pattern?', options:['IIFE (Immediately Invoked Function Expression)','Closures con bind()','Prototype chain','Constructor functions'], correct:0, explanation:'Las IIFEs creaban ámbitos privados: la función se ejecuta inmediatamente y devuelve un objeto con solo lo público expuesto, ocultando variables y funciones privadas.' },
  { id:44, category:'behavioral', question:'¿En qué se diferencia el patrón Observer del patrón Mediator en cuanto a acoplamiento?', options:['Observer: bajo acoplamiento directo. Mediator: los colegas no se conocen entre sí, solo al mediator','Observer: alto acoplamiento. Mediator: bajo acoplamiento','Ambos tienen exactamente el mismo nivel de acoplamiento','Observer: sin acoplamiento. Mediator: alto acoplamiento'], correct:0, explanation:'En Observer los objetos se referencian directamente (Subject conoce a Observers). En Mediator, los colegas solo conocen al Mediator, nunca entre sí — mayor desacoplamiento.' },
  { id:45, category:'creational', question:'¿Qué afirmación sobre Builder y Abstract Factory es correcta?', options:['Builder construye paso a paso (build() al final); Abstract Factory devuelve el producto inmediatamente','Builder crea familias; Abstract Factory construye paso a paso','Ambos usan herencia como mecanismo principal','Builder es obsoleto; Abstract Factory es su reemplazo moderno'], correct:0, explanation:'Builder enfatiza el proceso de construcción paso a paso. Abstract Factory devuelve productos de inmediato, enfocándose en la compatibilidad dentro de una familia.' },
  { id:46, category:'structural', question:'¿Qué permite hacer el JS Proxy nativo que no pueden hacer los otros patrones estructurales por sí solos?', options:['Interceptar cualquier operación (get, set, call, construct...) de forma transparente sin wrapping manual','Crear objetos inmutables','Optimizar el garbage collector','Compilar código en tiempo de ejecución'], correct:0, explanation:'El Proxy nativo de ES6 intercepta operaciones de bajo nivel sin necesidad de crear clases wrapper manuales. Es Adapter, Protection Proxy y Decorator en una sola API declarativa.' },
  { id:47, category:'behavioral', question:'Una máquina expendedora que cambia su comportamiento según si tiene dinero insertado o no, ¿qué patrón implementa?', options:['State','Strategy','Observer','Command'], correct:0, explanation:'State modela objetos cuyo comportamiento cambia según su estado interno. La máquina expendedora tiene estados (SinDinero, ConDinero, Vendiendo, SinStock) y cada estado responde diferente a los mismos eventos.' },
  { id:48, category:'mixed', question:'¿Qué significa "Programa a una interfaz, no a una implementación"?', options:['Depende de abstracciones (interfaces/clases abstractas), no de clases concretas','Siempre usa TypeScript en lugar de JavaScript','Cada clase debe implementar una interfaz explícita','Usa solo métodos públicos, nunca privados'], correct:0, explanation:'Significa que tu código debe depender de abstracciones (interfaces, clases abstractas) no de implementaciones concretas. Esto permite cambiar la implementación sin modificar el código cliente.' },
  { id:49, category:'structural', question:'¿Cuántos patrones estructurales definió el GoF?', options:['7','5','11','10'], correct:0, explanation:'GoF definió 7 patrones estructurales: Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy.' },
  { id:50, category:'behavioral', question:'¿Cuántos patrones de comportamiento definió el GoF?', options:['11','7','5','9'], correct:0, explanation:'GoF definió 11 patrones de comportamiento: Chain of Responsibility, Command, Interpreter, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor.' },
  { id:51, category:'mixed', question:'¿Qué patrón NO pertenece a los creacionales?', options:['Decorator','Singleton','Builder','Factory Method'], correct:0, explanation:'Decorator es un patrón estructural. Los 5 creacionales son: Singleton, Factory Method, Abstract Factory, Builder, Prototype.' },
  { id:52, category:'structural', question:'¿Qué patrón usarías para añadir caching transparente a una clase existente sin modificarla?', options:['Proxy','Singleton','Factory Method','Observer'], correct:0, explanation:'Un Proxy (específicamente un Caching Proxy) envuelve al objeto real e intercepta llamadas para devolver resultados cacheados sin modificar el original.' },
  { id:53, category:'mixed', question:'¿Cuál es la diferencia entre un patrón de diseño y un patrón arquitectónico?', options:['Los patrones de diseño operan a nivel de clases/objetos; los arquitectónicos a nivel de módulos/subsistemas','No hay diferencia — son sinónimos','Los patrones de diseño son más importantes','Los patrones arquitectónicos son obsoletos'], correct:0, explanation:'Los patrones de diseño (GoF) resuelven problemas a nivel de clases y objetos. Los patrones arquitectónicos (MVC, Microservicios) operan al nivel del sistema completo.' },
  { id:54, category:'behavioral', question:'¿Por qué el Visitor se basa en Double Dispatch?', options:['Para que el método correcto del visitor se seleccione según el tipo del elemento y del visitor, en lenguajes con single dispatch','Por razones históricas sin beneficio práctico','Para mejorar el rendimiento en tiempo de compilación','Para evitar el uso de interfaces'], correct:0, explanation:'En lenguajes con single dispatch (como Java, C++, JS), el método se selecciona solo por el tipo del receptor. Double dispatch añade una segunda indirección para que el método también dependa del tipo del argumento (el visitor concreto).' },
  { id:55, category:'creational', question:'¿Qué patrón creacional usa JavaScript internamente para su modelo de herencia?', options:['Prototype','Singleton','Factory Method','Builder'], correct:0, explanation:'JavaScript es un lenguaje basado en prototipos. La herencia se implementa mediante la cadena de prototipos ([[Prototype]]), no mediante clases tradicionales.' },
];

// ─── INIT ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupSplash();
  loadState();
  renderStudyTOC();
  renderStudyContent('intro');
  setupModeTabs();
  setupQuizSetup();
});

// ─── SPLASH ────────────────────────────────────────────────
function setupSplash() {
  const input = document.getElementById('username');
  const btn = document.getElementById('btn-start');

  input.addEventListener('input', () => {
    btn.disabled = input.value.trim().length < 2;
  });

  btn.addEventListener('click', () => {
    STATE.playerName = input.value.trim();
    document.getElementById('player-name-display').textContent = STATE.playerName;
    document.getElementById('splash').classList.remove('active');
    document.getElementById('app').classList.add('active');
    updateTopBar();
    checkBadges();
  });
}

// ─── STATE PERSISTENCE ─────────────────────────────────────
function loadState() {
  STATE._catCorrect = JSON.parse(localStorage.getItem('dpq_catCorrect')) || { creational:0, structural:0, behavioral:0 };
}
function saveState() {
  const keys = ['xp','totalCorrect','totalWrong','totalAnswered','bestStreak','quizzesCompleted','earnedBadges'];
  keys.forEach(k => localStorage.setItem('dpq_' + k, JSON.stringify(STATE[k])));
  localStorage.setItem('dpq_catCorrect', JSON.stringify(STATE._catCorrect));
}
function updateTopBar() {
  document.getElementById('level-badge').textContent = 'Nv. ' + level();
  document.getElementById('xp-bar').style.width = xpProgress() + '%';
  document.getElementById('xp-text').textContent = STATE.xp + ' / ' + xpForLevel(level() + 1) + ' XP';
  document.getElementById('streak-display').textContent = STATE.currentStreak;
  document.getElementById('correct-display').textContent = STATE.totalCorrect;
  document.getElementById('badge-count').textContent = STATE.earnedBadges.length;
}

// ─── TOASTS ────────────────────────────────────────────────
function toast(message, type) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

// ─── XP / LEVEL ────────────────────────────────────────────
function addXP(amount) {
  const oldLevel = level();
  STATE.xp += amount;
  const newLevel = level();
  updateTopBar();
  if (newLevel > oldLevel) {
    document.getElementById('level-badge').classList.add('level-up');
    setTimeout(() => document.getElementById('level-badge').classList.remove('level-up'), 600);
    toast('<i class="fas fa-arrow-up"></i> ¡Subiste a Nivel ' + newLevel + '!', 'xp');
  } else if (amount >= 20) {
    toast('<i class="fas fa-star"></i> +' + amount + ' XP', 'xp');
  }
  saveState();
  checkBadges();
}

// ─── BADGES ────────────────────────────────────────────────
function checkBadges(ctx) {
  let newBadge = false;
  for (const badge of BADGES) {
    if (STATE.earnedBadges.includes(badge.id)) continue;
    const earned = badge.check(STATE, ctx);
    if (earned) {
      STATE.earnedBadges.push(badge.id);
      newBadge = true;
      toast('<i class="' + badge.icon + '"></i> ¡Insignia: ' + badge.name + '!', 'badge');
    }
  }
  if (newBadge) {
    saveState();
    updateTopBar();
    if (document.getElementById('badges-mode').classList.contains('active')) renderBadges();
  }
}

function renderBadges() {
  const grid = document.getElementById('badges-grid');
  grid.innerHTML = BADGES.map(b => {
    const earned = STATE.earnedBadges.includes(b.id);
    return `<div class="badge-card ${earned ? 'earned' : 'locked'}">
      <div class="badge-icon"><i class="${b.icon}"></i></div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
      ${earned ? '<div style="color:var(--xp-gold);font-size:0.75rem;margin-top:0.3rem;">✓ Conseguida</div>' : ''}
    </div>`;
  }).join('');
}

// ─── STUDY MODE ────────────────────────────────────────────
function renderStudyTOC() {
  const toc = document.getElementById('study-toc');
  toc.innerHTML = STUDY.map(s =>
    '<li><a href="#' + s.id + '" data-id="' + s.id + '">' + s.title + '</a></li>'
  ).join('');

  toc.addEventListener('click', (e) => {
    e.preventDefault();
    const a = e.target.closest('a');
    if (!a) return;
    const id = a.dataset.id;
    renderStudyContent(id);
    toc.querySelectorAll('a').forEach(l => l.classList.remove('active'));
    a.classList.add('active');
  });
  // Highlight first item
  toc.querySelector('a[data-id="intro"]').classList.add('active');
}

function renderStudyContent(id) {
  const section = STUDY.find(s => s.id === id);
  if (!section) return;
  const content = document.getElementById('study-content');
  content.innerHTML = section.content;
  content.scrollTop = 0;
}

// ─── MODE TABS ─────────────────────────────────────────────
function setupModeTabs() {
  const tabs = document.querySelectorAll('.mode-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.mode;
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.querySelectorAll('.mode-panel').forEach(p => p.classList.remove('active'));
      document.getElementById(mode + '-mode').classList.add('active');
      if (mode === 'badges') renderBadges();
      if (mode === 'study') {
        const activeToc = document.querySelector('#study-toc a.active');
        if (activeToc) renderStudyContent(activeToc.dataset.id);
      }
    });
  });
}

// ─── QUIZ SETUP ────────────────────────────────────────────
function setupQuizSetup() {
  // Category checkboxes
  const container = document.getElementById('category-checks');
  const categories = [
    { key:'creational', label:'Creacionales' },
    { key:'structural', label:'Estructurales' },
    { key:'behavioral', label:'Comportamiento' },
    { key:'mixed', label:'Mixtos / Comparativos' },
  ];
  container.innerHTML = categories.map(c =>
    '<label><input type="checkbox" value="' + c.key + '" checked><span>' + c.label + '</span></label>'
  ).join('');

  document.getElementById('btn-start-quiz').addEventListener('click', startQuiz);
  document.getElementById('btn-next-question').addEventListener('click', nextQuestion);
  document.getElementById('btn-retry-quiz').addEventListener('click', resetQuiz);
}

function startQuiz() {
  const selectedCats = [...document.querySelectorAll('#category-checks input:checked')].map(c => c.value);
  if (selectedCats.length === 0) { alert('Selecciona al menos una categoría'); return; }

  const count = parseInt(document.getElementById('question-count').value);
  const timeLimit = parseInt(document.getElementById('time-limit').value);

  // Filter and shuffle
  let pool = QUESTIONS.filter(q => selectedCats.includes(q.category));
  pool = shuffle([...pool]);
  STATE.quizQuestions = pool.slice(0, Math.min(count, pool.length));
  STATE.quizIndex = 0;
  STATE.quizScore = 0;
  STATE.quizStreak = 0;
  STATE.quizBestStreak = 0;
  STATE.quizTimeLimit = timeLimit;

  document.getElementById('quiz-setup').classList.add('hidden');
  document.getElementById('quiz-active').classList.remove('hidden');
  document.getElementById('quiz-results').classList.add('hidden');
  document.getElementById('quiz-feedback').classList.add('hidden');

  if (timeLimit > 0) {
    document.getElementById('quiz-timer-container').classList.remove('hidden');
    document.getElementById('quiz-timer').textContent = timeLimit;
  } else {
    document.getElementById('quiz-timer-container').classList.add('hidden');
  }

  renderQuestion();
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function renderQuestion() {
  const q = STATE.quizQuestions[STATE.quizIndex];
  const total = STATE.quizQuestions.length;

  // Progress
  document.getElementById('quiz-progress-fill').style.width = ((STATE.quizIndex / total) * 100) + '%';
  document.getElementById('quiz-progress-text').textContent = (STATE.quizIndex + 1) + ' / ' + total;

  // Points potential (decreases with time in timed mode)
  const baseXP = 10;
  document.getElementById('quiz-points-potential').textContent = '+' + baseXP + ' XP';

  // Question
  document.getElementById('question-text').textContent = q.question;
  const codeContainer = document.getElementById('question-code-container');
  if (q.code) {
    codeContainer.classList.remove('hidden');
    document.getElementById('question-code').textContent = q.code;
  } else {
    codeContainer.classList.add('hidden');
  }

  // Options
  const letters = ['A', 'B', 'C', 'D'];
  const optionsList = document.getElementById('options-list');
  optionsList.innerHTML = q.options.map((opt, i) =>
    '<button class="option-btn" data-index="' + i + '">' +
    '<span class="option-letter">' + letters[i] + '</span>' +
    '<span>' + opt + '</span></button>'
  ).join('');

  optionsList.querySelectorAll('.option-btn').forEach(btn => {
    btn.addEventListener('click', () => selectAnswer(parseInt(btn.dataset.index)));
  });

  // Hide feedback
  document.getElementById('quiz-feedback').classList.add('hidden');
  document.getElementById('btn-next-question').classList.add('hidden');

  // Timer
  if (STATE.quizTimeLimit > 0) {
    STATE.timerSeconds = STATE.quizTimeLimit;
    document.getElementById('quiz-timer').textContent = STATE.timerSeconds;
    document.getElementById('quiz-timer-container').classList.remove('hidden', 'urgent');
    clearInterval(STATE.timerInterval);
    STATE.timerInterval = setInterval(() => {
      STATE.timerSeconds--;
      document.getElementById('quiz-timer').textContent = STATE.timerSeconds;
      if (STATE.timerSeconds <= 5) {
        document.getElementById('quiz-timer-container').classList.add('urgent');
      }
      if (STATE.timerSeconds <= 0) {
        clearInterval(STATE.timerInterval);
        timeUp();
      }
    }, 1000);
  }
}

function timeUp() {
  const q = STATE.quizQuestions[STATE.quizIndex];
  disableOptions();
  // showFeedback handles state updates
  showFeedback(false, -1, q);
}

function selectAnswer(index) {
  clearInterval(STATE.timerInterval);
  disableOptions();

  const q = STATE.quizQuestions[STATE.quizIndex];
  const correct = index === q.correct;

  // Highlight selected
  const btns = document.querySelectorAll('.option-btn');
  btns[index].classList.add('selected');
  btns[q.correct].classList.add('correct');
  if (!correct) btns[index].classList.add('wrong');

  showFeedback(correct, index, q);
}

function disableOptions() {
  document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);
}

function showFeedback(correct, selectedIndex, q) {
  const fb = document.getElementById('quiz-feedback');
  fb.classList.remove('hidden');
  document.getElementById('btn-next-question').classList.remove('hidden');

  const icon = document.getElementById('feedback-icon');
  const text = document.getElementById('feedback-text');
  const expl = document.getElementById('feedback-explanation');

  // Calculate XP
  let xpEarned = 0;
  const speedBonus = STATE.quizTimeLimit > 0 && STATE.timerSeconds > STATE.quizTimeLimit * 0.7;

  if (correct) {
    icon.className = 'feedback-icon correct';
    icon.innerHTML = '<i class="fas fa-check-circle"></i>';
    text.className = 'feedback-text correct';
    text.textContent = '¡Correcto!';
    STATE.quizScore++;
    STATE.quizStreak++;
    STATE.totalCorrect++;
    STATE.currentStreak++;
    if (STATE.quizStreak > STATE.quizBestStreak) STATE.quizBestStreak = STATE.quizStreak;
    if (STATE.currentStreak > STATE.bestStreak) STATE.bestStreak = STATE.currentStreak;

    xpEarned = 10;
    if (speedBonus) { xpEarned += 5; } // speed bonus
    if (STATE.quizStreak >= 3) { xpEarned += Math.min(STATE.quizStreak, 10); } // streak bonus
    expl.textContent = q.explanation;

    // Track category
    if (q.category !== 'mixed' && STATE._catCorrect[q.category] !== undefined) {
      STATE._catCorrect[q.category] = (STATE._catCorrect[q.category] || 0) + 1;
    }
  } else {
    icon.className = 'feedback-icon wrong';
    icon.innerHTML = '<i class="fas fa-times-circle"></i>';
    text.className = 'feedback-text wrong';
    text.textContent = selectedIndex === -1 ? '¡Tiempo agotado!' : 'Incorrecto';
    STATE.quizStreak = 0;
    STATE.currentStreak = 0;
    STATE.totalWrong++;
    expl.textContent = 'Respuesta correcta: ' + q.options[q.correct] + '. ' + q.explanation;
  }

  STATE.totalAnswered++;
  updateTopBar();

  if (xpEarned > 0) {
    document.getElementById('quiz-points-potential').textContent = '+' + xpEarned + ' XP';
    document.getElementById('quiz-points-potential').classList.add('xp-pop');
    setTimeout(() => document.getElementById('quiz-points-potential').classList.remove('xp-pop'), 400);
    addXP(xpEarned);
  }

  saveState();

  // Check if last question
  const isLast = STATE.quizIndex >= STATE.quizQuestions.length - 1;
  const nextBtn = document.getElementById('btn-next-question');
  if (isLast) {
    nextBtn.innerHTML = 'Ver Resultados <i class="fas fa-flag-checkered"></i>';
  } else {
    nextBtn.innerHTML = 'Siguiente <i class="fas fa-arrow-right"></i>';
  }
}

function nextQuestion() {
  STATE.quizIndex++;
  if (STATE.quizIndex >= STATE.quizQuestions.length) {
    showResults();
  } else {
    renderQuestion();
  }
}

function showResults() {
  document.getElementById('quiz-active').classList.add('hidden');
  document.getElementById('quiz-results').classList.remove('hidden');

  const total = STATE.quizQuestions.length;
  const score = STATE.quizScore;
  const pct = Math.round((score / total) * 100);
  // Completion bonus on top of per-question XP already awarded
  let completionBonus = 25;
  if (pct >= 90) completionBonus += 25;
  if (pct === 100) completionBonus += 50;

  document.getElementById('result-score').textContent = score + ' / ' + total;
  document.getElementById('result-xp').textContent = '+' + completionBonus + ' XP';
  document.getElementById('result-accuracy').textContent = pct + '%';
  document.getElementById('result-streak').textContent = STATE.quizBestStreak;

  // Show new badges
  const resultsBadges = document.getElementById('results-badges');
  const ctx = { total, pct, speedBonus: false };
  const newlyEarned = BADGES.filter(b => {
    return !STATE.earnedBadges.includes(b.id) && b.check(STATE, ctx);
  });
  STATE.earnedBadges.push(...newlyEarned.map(b => b.id));

  if (newlyEarned.length > 0) {
    resultsBadges.innerHTML = '<h3><i class="fas fa-award"></i> Nuevas Insignias</h3>' +
      newlyEarned.map(b => '<span class="badge-card earned" style="display:inline-block;margin:0.3rem;padding:0.6rem 1rem;"><div class="badge-icon" style="font-size:1.5rem;"><i class="' + b.icon + '"></i></div><div class="badge-name">' + b.name + '</div></span>').join('');
  } else {
    resultsBadges.innerHTML = '';
  }

  STATE.quizzesCompleted++;
  addXP(completionBonus);
  saveState();
  checkBadges(ctx);
}

function resetQuiz() {
  document.getElementById('quiz-results').classList.add('hidden');
  document.getElementById('quiz-setup').classList.remove('hidden');
}
