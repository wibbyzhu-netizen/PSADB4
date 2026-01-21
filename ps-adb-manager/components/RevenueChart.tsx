
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { RentalLog } from '../types';

interface Props {
  logs: RentalLog[];
}

const RevenueChart: React.FC<Props> = ({ logs }) => {
  // Aggregate by hour or day (simplified for demo)
  const data = logs.slice(-7).map(log => ({
    // Fixed typo: '2d-digit' to '2-digit'
    name: new Date(log.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    amount: log.totalCost,
    duration: log.duration
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
          <XAxis 
            dataKey="name" 
            stroke="#94a3b8" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false}
          />
          <YAxis 
            stroke="#94a3b8" 
            fontSize={10} 
            tickLine={false} 
            axisLine={false}
            tickFormatter={(value) => `Rp${value / 1000}k`}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }}
            itemStyle={{ color: '#60a5fa' }}
          />
          <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={index === data.length - 1 ? '#3b82f6' : '#1e40af'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default RevenueChart;
