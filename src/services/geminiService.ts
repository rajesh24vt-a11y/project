import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generatePythonCode(task: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate a high-quality, well-commented Python script using pandas and matplotlib/seaborn to perform the following COVID-19 data analysis task: ${task}. 
    Assume the dataset is available from 'https://raw.githubusercontent.com/owid/covid-19-data/master/public/data/owid-covid-data.csv'.
    Include:
    - Loading the data
    - Data cleaning
    - The specific calculations requested
    - A visualization section
    Return ONLY the python code block.`,
  });

  return response.text;
}
