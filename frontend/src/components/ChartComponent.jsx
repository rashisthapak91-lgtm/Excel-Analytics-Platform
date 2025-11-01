import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Pie, Scatter } from 'react-chartjs-2';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useMemo } from 'react';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

// 3D Bar component for Three.js
const Bar3D = ({ data, position, color }) => {
  const height = data / 10; // Scale height
  return (
    <mesh position={[position[0], height / 2, position[2]]}>
      <boxGeometry args={[0.8, height, 0.8]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
};

// 3D Column Chart Scene
const Column3DScene = ({ chartData }) => {
  const bars = useMemo(() => {
    if (!chartData?.datasets?.[0]?.data) return [];
    
    return chartData.datasets[0].data.map((value, index) => ({
      value,
      position: [index * 2 - chartData.datasets[0].data.length, 0, 0],
      color: chartData.datasets[0].backgroundColor?.[index] || '#3B82F6'
    }));
  }, [chartData]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <OrbitControls />
      {bars.map((bar, index) => (
        <Bar3D
          key={index}
          data={bar.value}
          position={bar.position}
          color={bar.color}
        />
      ))}
    </>
  );
};

// 3D Pie Slice component
const PieSlice3D = ({ startAngle, endAngle, value, color, radius = 2 }) => {
  const angle = endAngle - startAngle;
  const midAngle = startAngle + angle / 2;
  const x = Math.cos(midAngle) * radius * 0.1;
  const z = Math.sin(midAngle) * radius * 0.1;
  
  return (
    <mesh position={[x, 0, z]}>
      <cylinderGeometry args={[radius, radius, 0.5, 16, 1, false, startAngle, angle]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
};

// 3D Pie Chart Scene
const Pie3DScene = ({ chartData }) => {
  const slices = useMemo(() => {
    if (!chartData?.datasets?.[0]?.data) return [];
    
    const total = chartData.datasets[0].data.reduce((sum, value) => sum + value, 0);
    let currentAngle = 0;
    
    return chartData.datasets[0].data.map((value, index) => {
      const sliceAngle = (value / total) * Math.PI * 2;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      currentAngle = endAngle;
      
      return {
        startAngle,
        endAngle,
        value,
        color: chartData.datasets[0].backgroundColor?.[index] || '#3B82F6'
      };
    });
  }, [chartData]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <OrbitControls />
      {slices.map((slice, index) => (
        <PieSlice3D
          key={index}
          startAngle={slice.startAngle}
          endAngle={slice.endAngle}
          value={slice.value}
          color={slice.color}
        />
      ))}
    </>
  );
};

const ChartComponent = ({ data, type, options = {} }) => {
  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
      },
    },
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: false,
      },
    },
    ...options,
  };

  // Handle 3D charts
  if (type === 'column3d' || type === 'bar3d') {
    return (
      <div className="w-full h-full">
        <Canvas camera={{ position: [5, 5, 5] }}>
          <Column3DScene chartData={data} />
        </Canvas>
      </div>
    );
  }

  if (type === 'pie3d') {
    return (
      <div className="w-full h-full">
        <Canvas camera={{ position: [0, 5, 5] }}>
          <Pie3DScene chartData={data} />
        </Canvas>
      </div>
    );
  }

  // Handle 2D charts
  switch (type) {
    case 'bar':
      return <Bar data={data} options={defaultOptions} />;
    
    case 'line':
      return <Line data={data} options={defaultOptions} />;
    
    case 'pie':
      return <Pie data={data} options={{
        ...defaultOptions,
        scales: undefined, // Pie charts don't need scales
      }} />;
    
    case 'scatter':
      return <Scatter data={data} options={defaultOptions} />;
    
    case 'area':
      // Area chart is just a line chart with fill
      const areaData = {
        ...data,
        datasets: data.datasets.map(dataset => ({
          ...dataset,
          fill: true,
          backgroundColor: dataset.backgroundColor || 'rgba(59, 130, 246, 0.1)',
          borderColor: dataset.borderColor || '#3B82F6',
        }))
      };
      return <Line data={areaData} options={defaultOptions} />;
    
    default:
      return <Bar data={data} options={defaultOptions} />;
  }
};

export default ChartComponent;
