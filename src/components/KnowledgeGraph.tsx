"use client";

import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { SimulationNodeDatum, SimulationLinkDatum } from 'd3';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

interface GraphNode extends SimulationNodeDatum {
  id: string;
  name: string;
  type: string;
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  label: string;
  value?: number;
}

interface KnowledgeGraphProps {
  data: {
    nodes: { id: string; name: string; type: string }[];
    links: { source: string; target: string; label: string }[];
  };
  onNodeClick: (nodeId: string) => void;
}

// Color mapping for different node types
const nodeColors: Record<string, string> = {
  company: '#F39F41',     // Bloomberg amber
  person: '#4AF6C3',      // Cyan
  technology: '#00FF00',  // Green
  patent: '#0068FF',      // Blue
  concept: '#A855F7',     // Purple
  default: '#F39F41',     // Default amber
};

const getNodeColor = (type: string): string => {
  return nodeColors[type.toLowerCase()] || nodeColors.default;
};

const KnowledgeGraph: React.FC<KnowledgeGraphProps> = ({ data, onNodeClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Get unique node types for legend (with null safety)
  const nodeTypes = [...new Set((data?.nodes || []).map(n => n.type?.toLowerCase() || 'default'))];

  const handleZoomIn = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(300)
        .call(zoomBehaviorRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(300)
        .call(zoomBehaviorRef.current.scaleBy, 0.7);
    }
  };

  const handleReset = () => {
    if (svgRef.current && zoomBehaviorRef.current) {
      d3.select(svgRef.current)
        .transition()
        .duration(300)
        .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
    }
  };

  useEffect(() => {
    if (!data || !svgRef.current || !containerRef.current) return;

    // Validate data - ensure nodes and links exist and are arrays
    if (!data.nodes || !Array.isArray(data.nodes) || data.nodes.length === 0) {
      console.warn('KnowledgeGraph: No valid nodes provided');
      return;
    }

    const container = containerRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    // Create a group for zooming
    const g = svg.append('g');

    // Setup zoom behavior
    const zoomBehavior = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoom(event.transform.k);
      });

    svg.call(zoomBehavior);
    zoomBehaviorRef.current = zoomBehavior;

    const nodes: GraphNode[] = data.nodes.map(d => ({ ...d }));

    // Create a set of valid node IDs for link validation
    const nodeIds = new Set(nodes.map(n => n.id));

    // Filter links to only include those with valid source and target nodes
    const links: GraphLink[] = (data.links || [])
      .filter(d => nodeIds.has(d.source) && nodeIds.has(d.target))
      .map(d => ({ ...d }));

    const simulation = d3.forceSimulation<GraphNode>(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links).id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40));

    // Draw links
    const link = g.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', '#444')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', d => Math.sqrt(d.value || 1) + 1);

    // Draw link labels
    const linkLabel = g.append('g')
      .attr('class', 'link-labels')
      .selectAll('text')
      .data(links)
      .join('text')
      .text(d => d.label)
      .attr('fill', '#666')
      .attr('font-size', '9px')
      .attr('text-anchor', 'middle');

    // Draw nodes
    const node = g.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .call(drag(simulation) as any)
      .on('click', (_event, d) => {
        onNodeClick(d.id);
      });

    // Node circles with type-based colors
    node.append('circle')
      .attr('r', 12)
      .attr('fill', d => getNodeColor(d.type))
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .attr('stroke-opacity', 0.3);

    // Node labels
    node.append('text')
      .text(d => d.name.length > 15 ? d.name.slice(0, 15) + '...' : d.name)
      .attr('x', 16)
      .attr('y', 4)
      .attr('fill', '#ccc')
      .attr('font-size', '11px')
      .attr('font-family', 'IBM Plex Mono, monospace');

    // Node type indicator (small text below)
    node.append('text')
      .text(d => d.type)
      .attr('x', 16)
      .attr('y', 16)
      .attr('fill', d => getNodeColor(d.type))
      .attr('font-size', '8px')
      .attr('font-family', 'IBM Plex Mono, monospace')
      .attr('opacity', 0.7);

    // Hover effects
    node
      .on('mouseenter', function() {
        d3.select(this).select('circle')
          .transition()
          .duration(200)
          .attr('r', 16)
          .attr('stroke-opacity', 0.8);
      })
      .on('mouseleave', function() {
        d3.select(this).select('circle')
          .transition()
          .duration(200)
          .attr('r', 12)
          .attr('stroke-opacity', 0.3);
      });

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as GraphNode).x ?? 0)
        .attr('y1', d => (d.source as GraphNode).y ?? 0)
        .attr('x2', d => (d.target as GraphNode).x ?? 0)
        .attr('y2', d => (d.target as GraphNode).y ?? 0);

      linkLabel
        .attr('x', d => ((d.source as GraphNode).x! + (d.target as GraphNode).x!) / 2)
        .attr('y', d => ((d.source as GraphNode).y! + (d.target as GraphNode).y!) / 2);

      node.attr('transform', d => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    function drag(simulation: d3.Simulation<GraphNode, undefined>) {
      function dragstarted(event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
      }

      function dragged(event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
      }

      function dragended(event: d3.D3DragEvent<SVGGElement, GraphNode, GraphNode>) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
      }

      return d3.drag<SVGGElement, GraphNode>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
    }

    // Cleanup on unmount
    return () => {
      simulation.stop();
    };
  }, [data, onNodeClick]);

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && svgRef.current) {
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        d3.select(svgRef.current).attr('viewBox', `0 0 ${width} ${height}`);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="relative w-full h-full min-h-[400px]" ref={containerRef}>
      {/* Zoom controls */}
      <div className="absolute top-2 right-2 flex flex-col gap-1 z-10">
        <button
          onClick={handleZoomIn}
          className="p-2 bg-[#1a1a1a] border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10 transition-colors"
          aria-label="Zoom in"
        >
          <ZoomIn size={16} className="text-bloomberg-amber" />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-2 bg-[#1a1a1a] border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10 transition-colors"
          aria-label="Zoom out"
        >
          <ZoomOut size={16} className="text-bloomberg-amber" />
        </button>
        <button
          onClick={handleReset}
          className="p-2 bg-[#1a1a1a] border border-bloomberg-amber/30 hover:bg-bloomberg-amber/10 transition-colors"
          aria-label="Reset view"
        >
          <Maximize2 size={16} className="text-bloomberg-amber" />
        </button>
        <div className="text-xs text-center text-muted-foreground mt-1">
          {Math.round(zoom * 100)}%
        </div>
      </div>

      {/* Legend */}
      <div className="absolute bottom-2 left-2 bg-[#1a1a1a]/90 border border-bloomberg-amber/30 p-2 z-10">
        <div className="text-xs font-bold text-bloomberg-amber mb-2">Legend</div>
        <div className="space-y-1">
          {nodeTypes.map((type) => (
            <div key={type} className="flex items-center gap-2 text-xs">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: getNodeColor(type) }}
              />
              <span className="text-muted-foreground capitalize">{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Instructions */}
      <div className="absolute bottom-2 right-2 text-xs text-muted-foreground z-10">
        Drag to move • Scroll to zoom • Click nodes to filter
      </div>

      <svg
        ref={svgRef}
        className="w-full h-full"
        style={{ minHeight: '400px' }}
      />
    </div>
  );
};

export default KnowledgeGraph;
