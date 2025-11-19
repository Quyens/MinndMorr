import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const EmotionChart = ({ emotions, type = 'line' }) => {
  // Process emotions data for the last 7 days
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push(date.toISOString().split('T')[0]);
    }
    return days;
  };

  const processEmotionData = () => {
    const days = getLast7Days();
    const emotionCounts = {
      happy: new Array(7).fill(0),
      sad: new Array(7).fill(0),
      angry: new Array(7).fill(0),
      fearful: new Array(7).fill(0),
      disgusted: new Array(7).fill(0),
      surprised: new Array(7).fill(0),
      neutral: new Array(7).fill(0),
      excited: new Array(7).fill(0),
      content: new Array(7).fill(0)
    };

    // Count emotions by day
    emotions.forEach(emotion => {
      const emotionDate = new Date(emotion.createdAt).toISOString().split('T')[0];
      const dayIndex = days.indexOf(emotionDate);
      
      if (dayIndex !== -1 && emotionCounts[emotion.emotion]) {
        emotionCounts[emotion.emotion][dayIndex]++;
      }
    });

    return emotionCounts;
  };

  const emotionData = processEmotionData();
  const days = getLast7Days().map(day => {
    const date = new Date(day);
    return date.toLocaleDateString('vi-VN', { weekday: 'short', month: 'short', day: 'numeric' });
  });

  const chartData = {
    labels: days,
    datasets: [
      {
        label: 'Vui vẻ',
        data: emotionData.happy,
        borderColor: 'rgb(255, 193, 7)',
        backgroundColor: 'rgba(255, 193, 7, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Buồn bã',
        data: emotionData.sad,
        borderColor: 'rgb(13, 110, 253)',
        backgroundColor: 'rgba(13, 110, 253, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Tức giận',
        data: emotionData.angry,
        borderColor: 'rgb(220, 53, 69)',
        backgroundColor: 'rgba(220, 53, 69, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Sợ hãi',
        data: emotionData.fearful,
        borderColor: 'rgb(111, 66, 193)',
        backgroundColor: 'rgba(111, 66, 193, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Ngạc nhiên',
        data: emotionData.surprised,
        borderColor: 'rgb(253, 126, 20)',
        backgroundColor: 'rgba(253, 126, 20, 0.1)',
        tension: 0.4,
      },
      {
        label: 'Trung tính',
        data: emotionData.neutral,
        borderColor: 'rgb(108, 117, 125)',
        backgroundColor: 'rgba(108, 117, 125, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          padding: 20,
        },
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
    interaction: {
      intersect: false,
      mode: 'index',
    },
  };

  // Calculate emotion distribution for pie chart
  const getEmotionDistribution = () => {
    const distribution = {};
    emotions.forEach(emotion => {
      distribution[emotion.emotion] = (distribution[emotion.emotion] || 0) + 1;
    });
    return distribution;
  };

  const emotionDistribution = getEmotionDistribution();
  const totalEmotions = emotions.length;

  const pieData = {
    labels: Object.keys(emotionDistribution).map(emotion => {
      const labels = {
        happy: 'Vui vẻ',
        sad: 'Buồn bã',
        angry: 'Tức giận',
        fearful: 'Sợ hãi',
        disgusted: 'Ghê tởm',
        surprised: 'Ngạc nhiên',
        neutral: 'Trung tính',
        excited: 'Hào hứng',
        content: 'Hài lòng'
      };
      return labels[emotion] || emotion;
    }),
    datasets: [
      {
        data: Object.values(emotionDistribution),
        backgroundColor: [
          'rgba(255, 193, 7, 0.8)',
          'rgba(13, 110, 253, 0.8)',
          'rgba(220, 53, 69, 0.8)',
          'rgba(111, 66, 193, 0.8)',
          'rgba(25, 135, 84, 0.8)',
          'rgba(253, 126, 20, 0.8)',
          'rgba(108, 117, 125, 0.8)',
          'rgba(255, 105, 180, 0.8)',
          'rgba(75, 85, 99, 0.8)',
        ],
        borderColor: [
          'rgb(255, 193, 7)',
          'rgb(13, 110, 253)',
          'rgb(220, 53, 69)',
          'rgb(111, 66, 193)',
          'rgb(25, 135, 84)',
          'rgb(253, 126, 20)',
          'rgb(108, 117, 125)',
          'rgb(255, 105, 180)',
          'rgb(75, 85, 99)',
        ],
        borderWidth: 2,
      },
    ],
  };

  if (emotions.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-white/60">
        <div className="text-center">
          <div className="text-4xl mb-4">📊</div>
          <p className="text-white/80">Chưa có dữ liệu cảm xúc</p>
          <p className="text-sm text-white/60">Hãy bắt đầu ghi lại cảm xúc của bạn!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Line Chart */}
      <div className="chart-container">
        <Line data={chartData} options={options} />
      </div>

      {/* Emotion Distribution */}
      {Object.keys(emotionDistribution).length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold mb-4 text-gradient">Phân bố cảm xúc</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Object.entries(emotionDistribution).map(([emotion, count]) => {
              const percentage = ((count / totalEmotions) * 100).toFixed(1);
              const emojis = {
                happy: '😊',
                sad: '😢',
                angry: '😠',
                fearful: '😨',
                disgusted: '🤢',
                surprised: '😲',
                neutral: '😐',
                excited: '🤩',
                content: '😌'
              };
              
              const labels = {
                happy: 'Vui vẻ',
                sad: 'Buồn bã',
                angry: 'Tức giận',
                fearful: 'Sợ hãi',
                disgusted: 'Ghê tởm',
                surprised: 'Ngạc nhiên',
                neutral: 'Trung tính',
                excited: 'Hào hứng',
                content: 'Hài lòng'
              };

              return (
                <div key={emotion} className="glass rounded-xl p-4 text-center border border-white/10 hover:border-white/30 transition-all duration-300">
                  <div className="text-2xl mb-2">{emojis[emotion] || '😐'}</div>
                  <div className="font-medium text-white">{labels[emotion] || emotion}</div>
                  <div className="text-sm text-white/80">{count} lần</div>
                  <div className="text-xs text-white/60">{percentage}%</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmotionChart;
