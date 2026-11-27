const $ = id => document.getElementById(id);
let humanChart = null, mosquitoChart = null, mcChart = null, latestPath = [];

function readParams() {
  const p = {};
  ["Nh","Ih0","Iv0","Nv","a","bhv","bvh","kh","kv","gamma","muh","muv","sigma","eta","days","seed"].forEach(k => p[k] = Number($(k).value));
  p.dt = Number($("dt").value);
  if (p.Nh <= p.Ih0 || p.Nv <= p.Iv0) throw new Error("Initial infectious counts must be smaller than their total populations.");
  if (Object.values(p).some(v => !Number.isFinite(v))) throw new Error("Please enter valid numeric parameters.");
  return p;
}

function chartOptions(title, yTitle) {
  return {
    responsive:true, maintainAspectRatio:true, interaction:{mode:"index",intersect:false},
    plugins:{legend:{position:"bottom"},title:{display:false,text:title}},
    scales:{x:{title:{display:true,text:"Time (days)"}},y:{beginAtZero:true,title:{display:true,text:yTitle}}}
  };
}

function drawHuman(data) {
  if (humanChart) humanChart.destroy();
  humanChart = new Chart($("humanChart"), {
    type:"line",
    data:{labels:data.map(x=>x.day),datasets:[
      {label:"Susceptible humans Sₕ",data:data.map(x=>x.Sh),borderColor:"#3478c7",pointRadius:0},
      {label:"Exposed humans Eₕ",data:data.map(x=>x.Eh),borderColor:"#e3a12f",pointRadius:0},
      {label:"Infectious humans Iₕ",data:data.map(x=>x.Ih),borderColor:"#d84c4c",pointRadius:0},
      {label:"Recovered humans Rₕ",data:data.map(x=>x.Rh),borderColor:"#25966a",pointRadius:0}
    ]},options:chartOptions("Human compartments","Number of people")
  });
}
function drawMosquito(data) {
  if (mosquitoChart) mosquitoChart.destroy();
  mosquitoChart = new Chart($("mosquitoChart"), {
    type:"line",
    data:{labels:data.map(x=>x.day),datasets:[
      {label:"Susceptible mosquitoes Sᵥ",data:data.map(x=>x.Sv),borderColor:"#3478c7",pointRadius:0},
      {label:"Exposed mosquitoes Eᵥ",data:data.map(x=>x.Ev),borderColor:"#e3a12f",pointRadius:0},
      {label:"Infectious mosquitoes Iᵥ",data:data.map(x=>x.Iv),borderColor:"#d84c4c",pointRadius:0}
    ]},options:chartOptions("Mosquito compartments","Number of mosquitoes")
  });
}
function updateMetrics(data) {
  const peak = data.reduce((a,b)=>b.Ih>a.Ih?b:a,data[0]);
  $("peakI").textContent = Math.round(peak.Ih).toLocaleString();
  $("peakDay").textContent = peak.day;
  $("peakV").textContent = Math.round(Math.max(...data.map(x=>x.Iv))).toLocaleString();
  $("finalR").textContent = Math.round(data[data.length-1].Rh).toLocaleString();
}
function runOne() {
  try {
    const p = readParams();
    latestPath = simulateDengue(p);
    drawHuman(latestPath); drawMosquito(latestPath); updateMetrics(latestPath);
    $("status").textContent = `Completed one stochastic path using seed ${p.seed}.`;
    $("csvBtn").disabled = false;
  } catch(e) { $("status").textContent = e.message; }
}
function runMC() {
  try {
    const p = readParams();
    $("status").textContent = "Running 100 paths…";
    setTimeout(() => {
      const result = monteCarlo(p,100);
      const s = result.summary;
      if (mcChart) mcChart.destroy();
      mcChart = new Chart($("mcChart"), {
        type:"line",
        data:{labels:s.map(x=>x.day),datasets:[
          {label:"90th percentile",data:s.map(x=>x.high),borderColor:"#e0a23a",backgroundColor:"transparent",pointRadius:0,borderWidth:1},
          {label:"Median infectious humans",data:s.map(x=>x.median),borderColor:"#b83246",pointRadius:0,borderWidth:2},
          {label:"10th percentile",data:s.map(x=>x.low),borderColor:"#e0a23a",backgroundColor:"transparent",pointRadius:0,borderWidth:1}
        ]},options:chartOptions("Monte Carlo uncertainty","Infectious humans")
      });
      $("status").textContent = "Completed 100 independent Monte Carlo paths. Percentiles summarize simulated uncertainty.";
    },20);
  } catch(e) { $("status").textContent = e.message; }
}
function downloadCSV() {
  if (!latestPath.length) return;
  const keys = ["day","Sh","Eh","Ih","Rh","Sv","Ev","Iv"];
  const rows = [keys.join(","), ...latestPath.map(row=>keys.map(k=>row[k]).join(","))];
  const blob = new Blob([rows.join("\\n")],{type:"text/csv"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download="stoch-epic-single-path.csv"; a.click();
  URL.revokeObjectURL(url);
}
$("runBtn").addEventListener("click",runOne);
$("mcBtn").addEventListener("click",runMC);
$("csvBtn").addEventListener("click",downloadCSV);
$("resetBtn").addEventListener("click",()=>location.reload());
runOne();
