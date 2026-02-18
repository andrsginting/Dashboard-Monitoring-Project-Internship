import os from 'os';
import { getDiskInfo } from 'node-disk-info';
import Docker from 'dockerode';

export async function getSystemStats() {
  // CPU usage (average over all cores)
  const cpus = os.cpus();
  const cpuLoad = cpus.reduce((acc, cpu) => {
    const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
    return acc + (1 - cpu.times.idle / total);
  }, 0) / cpus.length * 100;

  // Memory usage
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memPercent = (usedMem / totalMem) * 100;

  // Disk usage
  let disks = {};
  try {
    const diskInfo = await getDiskInfo();
    disks = diskInfo.reduce((acc, d) => {
      acc[d.mounted] = {
        percentage: Math.round((d.used / d.blocks) * 100),
        total: (d.blocks / (1024 ** 3)).toFixed(2) + 'GB',
        used: (d.used / (1024 ** 3)).toFixed(2) + 'GB'
      };
      return acc;
    }, {});
  } catch (e) {
    disks = {};
  }

  // Docker info
  let docker = [];
  let dockerVersion = '';
  let apiVersion = '';
  try {
    const dockerode = new Docker();
    dockerVersion = (await dockerode.version()).Version;
    apiVersion = (await dockerode.version()).ApiVersion;
    const containers = await dockerode.listContainers({ all: true });
    docker = containers.map(c => ({
      name: c.Names[0]?.replace(/^\//, '') || c.Id,
      status: c.Status,
      cpu: 'N/A', // For real CPU/mem stats, use docker stats API
      memory: 'N/A'
    }));
  } catch (e) {
    docker = [];
  }

  return {
    cpu: Math.round(cpuLoad),
    memory: {
      percentage: Math.round(memPercent),
      total: (totalMem / (1024 ** 3)).toFixed(2) + 'GB',
      used: (usedMem / (1024 ** 3)).toFixed(2) + 'GB'
    },
    disks,
    docker,
    dockerVersion,
    apiVersion
  };
}
