/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Cell, Legend
} from 'recharts';
import { 
  Activity, 
  Skull, 
  Globe, 
  TrendingUp, 
  Code2, 
  Database, 
  ChevronRight, 
  Download,
  Terminal,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { generatePythonCode } from './services/geminiService';
import { cn } from './lib/utils';

// Types
interface CountryData {
  country: string;
  cases: number;
  deaths: number;
  recovered: number;
  active: number;
  critical: number;
  casesPerOneMillion: number;
  deathsPerOneMillion: number;
  tests: number;
  population: number;
  continent: string;
  countryInfo: {
    flag: string;
  };
}

interface HistoricalData {
  timeline: {
    cases: Record<string, number>;
    deaths: Record<string, number>;
    recovered: Record<string, number>;
  };
}

export default function App() {
  const [countries, setCountries] = useState<CountryData[]>([]);
  const [indiaHistory, setIndiaHistory] = useState<{ date: string; cases: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pythonCode, setPythonCode] = useState<string>('');
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'code'>('dashboard');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [countriesRes, indiaRes] = await Promise.all([
        fetch('https://disease.sh/v3/covid-19/countries?sort=cases'),
        fetch('https://disease.sh/v3/covid-19/historical/India?lastdays=30')
      ]);

      if (!countriesRes.ok || !indiaRes.ok) throw new Error('Failed to fetch data');

      const countriesData: CountryData[] = await countriesRes.json();
      const indiaData: HistoricalData = await indiaRes.json();

      setCountries(countriesData);

      // Format India historical data for Recharts
      const formattedIndia = Object.entries(indiaData.timeline.cases).map(([date, cases]) => ({
        date,
        cases
      }));
      setIndiaHistory(formattedIndia);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const task = "Analyze COVID dataset. Calculate: Total cases by country, Death rate percentage, Top 5 affected countries, and Plot line chart for India cases.";
      const code = await generatePythonCode(task);
      setPythonCode(code || '');
      setActiveTab('code');
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const top5Countries = useMemo(() => {
    return countries.slice(0, 5).map(c => ({
      name: c.country,
      cases: c.cases,
      deathRate: ((c.deaths / c.cases) * 100).toFixed(2)
    }));
  }, [countries]);

  const globalStats = useMemo(() => {
    const totalCases = countries.reduce((acc, c) => acc + c.cases, 0);
    const totalDeaths = countries.reduce((acc, c) => acc + c.deaths, 0);
    return {
      totalCases,
      totalDeaths,
      avgDeathRate: ((totalDeaths / totalCases) * 100).toFixed(2)
    };
  }, [countries]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#E4E3E0]">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="w-8 h-8 animate-spin text-[#141414]" />
          <p className="font-mono text-sm uppercase tracking-widest opacity-50">Initializing Data Stream...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="font-serif italic text-3xl md:text-4xl leading-none">COVID-19 Data Analyst</h1>
          <p className="font-mono text-[10px] uppercase tracking-widest mt-2 opacity-50 flex items-center gap-2">
            <Activity className="w-3 h-3" /> Real-time Epidemiological Intelligence
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "px-4 py-2 font-mono text-xs uppercase tracking-tighter border border-[#141414] transition-all",
              activeTab === 'dashboard' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
            )}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('code')}
            className={cn(
              "px-4 py-2 font-mono text-xs uppercase tracking-tighter border border-[#141414] transition-all flex items-center gap-2",
              activeTab === 'code' ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#141414]/5"
            )}
          >
            <Code2 className="w-3 h-3" /> Python Code
          </button>
        </div>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Global Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard 
                  label="Aggregate Cases" 
                  value={globalStats.totalCases.toLocaleString()} 
                  icon={<Globe className="w-4 h-4" />} 
                />
                <StatCard 
                  label="Aggregate Deaths" 
                  value={globalStats.totalDeaths.toLocaleString()} 
                  icon={<Skull className="w-4 h-4" />} 
                />
                <StatCard 
                  label="Global Lethality" 
                  value={`${globalStats.avgDeathRate}%`} 
                  icon={<TrendingUp className="w-4 h-4" />} 
                />
              </div>

              {/* Main Content Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Top 5 Chart */}
                <div className="border border-[#141414] p-6 bg-white/50">
                  <h2 className="font-serif italic text-xl mb-6">01. Top 5 Affected Jurisdictions</h2>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={top5Countries} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#141414" opacity={0.1} />
                        <XAxis type="number" hide />
                        <YAxis 
                          dataKey="name" 
                          type="category" 
                          width={100} 
                          tick={{ fontSize: 12, fontFamily: 'JetBrains Mono' }}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#141414', border: 'none', color: '#E4E3E0', fontFamily: 'JetBrains Mono' }}
                          itemStyle={{ color: '#E4E3E0' }}
                        />
                        <Bar dataKey="cases" fill="#141414">
                          {top5Countries.map((entry, index) => (
                            <Cell key={`cell-${index}`} fillOpacity={1 - index * 0.15} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* India Line Chart */}
                <div className="border border-[#141414] p-6 bg-white/50">
                  <h2 className="font-serif italic text-xl mb-6">02. India: Case Velocity (Last 30 Days)</h2>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={indiaHistory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#141414" opacity={0.1} />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                          interval={5}
                        />
                        <YAxis 
                          tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                          tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#141414', border: 'none', color: '#E4E3E0', fontFamily: 'JetBrains Mono' }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="cases" 
                          stroke="#141414" 
                          strokeWidth={2} 
                          dot={false}
                          activeDot={{ r: 4, fill: '#141414' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Country Table */}
              <div className="border border-[#141414] overflow-hidden">
                <div className="bg-[#141414] text-[#E4E3E0] p-4 flex justify-between items-center">
                  <h2 className="font-serif italic text-lg">03. Jurisdictional Breakdown</h2>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-[10px] uppercase opacity-50">Sorted by Total Cases</span>
                    <button 
                      onClick={handleGenerateCode}
                      disabled={isGeneratingCode}
                      className="bg-[#E4E3E0] text-[#141414] px-3 py-1 font-mono text-[10px] uppercase tracking-tighter hover:bg-white transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                      {isGeneratingCode ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Terminal className="w-3 h-3" />}
                      Generate Analysis Script
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <div className="min-w-[800px]">
                    <div className="data-row bg-[#141414]/5">
                      <div className="col-header">Flag</div>
                      <div className="col-header">Country</div>
                      <div className="col-header">Total Cases</div>
                      <div className="col-header">Total Deaths</div>
                      <div className="col-header">Death Rate (%)</div>
                    </div>
                    {countries.slice(0, 20).map((c) => (
                      <div key={c.country} className="data-row">
                        <div className="flex items-center">
                          <img src={c.countryInfo.flag} alt={c.country} className="w-6 h-4 object-cover border border-[#141414]/10" />
                        </div>
                        <div className="font-medium">{c.country}</div>
                        <div className="data-value">{c.cases.toLocaleString()}</div>
                        <div className="data-value">{c.deaths.toLocaleString()}</div>
                        <div className="data-value text-red-600 font-bold">
                          {((c.deaths / c.cases) * 100).toFixed(2)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-4 border-t border-[#141414] bg-white/30 text-center">
                  <p className="font-mono text-[10px] uppercase opacity-50">Showing top 20 countries by volume</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="code"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-4xl mx-auto"
            >
              <div className="border border-[#141414] bg-white p-8">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <h2 className="font-serif italic text-3xl">Python Analysis Script</h2>
                    <p className="font-mono text-xs uppercase tracking-widest mt-2 opacity-50">Automated Data Science Generation</p>
                  </div>
                  <button 
                    onClick={handleGenerateCode}
                    disabled={isGeneratingCode}
                    className="border border-[#141414] px-4 py-2 font-mono text-xs uppercase hover:bg-[#141414] hover:text-[#E4E3E0] transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isGeneratingCode ? <RefreshCw className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    Regenerate
                  </button>
                </div>

                {pythonCode ? (
                  <div className="markdown-body">
                    <Markdown>{pythonCode}</Markdown>
                  </div>
                ) : (
                  <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="p-4 rounded-full bg-[#141414]/5">
                      <Terminal className="w-8 h-8 opacity-20" />
                    </div>
                    <p className="font-serif italic text-xl">No script generated yet.</p>
                    <button 
                      onClick={handleGenerateCode}
                      disabled={isGeneratingCode}
                      className="bg-[#141414] text-[#E4E3E0] px-6 py-3 font-mono text-sm uppercase tracking-widest hover:bg-[#141414]/90 transition-all flex items-center gap-3 disabled:opacity-50"
                    >
                      {isGeneratingCode ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Code2 className="w-4 h-4" />}
                      Generate Python Analysis
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#141414] p-8 mt-12 bg-[#141414] text-[#E4E3E0]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <p className="font-serif italic text-xl">Data Integrity & Sourcing</p>
            <p className="font-mono text-[10px] uppercase tracking-widest mt-2 opacity-50">
              Aggregated from disease.sh and Our World in Data. 
              Refreshed every 10 minutes.
            </p>
          </div>
          <div className="flex flex-col md:items-end justify-center">
            <div className="flex gap-4">
              <a href="#" className="font-mono text-[10px] uppercase tracking-widest hover:underline">API Documentation</a>
              <a href="#" className="font-mono text-[10px] uppercase tracking-widest hover:underline">Export CSV</a>
              <a href="#" className="font-mono text-[10px] uppercase tracking-widest hover:underline">System Status</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="border border-[#141414] p-6 bg-white/50 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
        {icon}
      </div>
      <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-2">{label}</p>
      <p className="font-mono text-3xl font-bold tracking-tighter">{value}</p>
      <div className="mt-4 h-1 w-full bg-[#141414]/5">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: '100%' }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full bg-[#141414]"
        />
      </div>
    </div>
  );
}
